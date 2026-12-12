import express, { Response } from "express";
import cors from "cors";
import crypto from "node:crypto";
import { redactPayload } from "./redactor.js";
import {
  insertSpan,
  listSessions,
  listSpans,
  SpanRecord,
  clearAllData,
} from "./db.js";

import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "./swagger.js";

const app = express();
const PORT = Number(process.env.PORT || 4318);
const UPSTREAM_MCP_URL =
  process.env.UPSTREAM_MCP_URL || "https://mcp.indices.io";

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Connected React dashboard SSE clients
const sseClients = new Set<Response>();

function broadcastEvent(event: Record<string, unknown>) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

// Extract clean method label (e.g., "tools/call:web_extract")
function extractMethodLabel(reqMethod: string, body: any): string {
  if (!body || typeof body !== "object") return reqMethod;
  if (body.method === "tools/call" && body.params?.name) {
    return `tools/call:${body.params.name}`;
  }
  return body.method || reqMethod;
}

// 1. Live SSE stream for the frontend dashboard
app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.add(res);
  req.on("close", () => sseClients.delete(res));
});

// 2. Health check
app.get("/api/health", (_req, res) => {
  const spans = listSpans();
  res.json({
    ok: true,
    upstream: UPSTREAM_MCP_URL,
    recordedSpans: spans.length,
  });
});

// 3. List grouped sessions
app.get("/api/sessions", (_req, res) => {
  res.json({ sessions: listSessions() });
});

// 4. List spans (optionally filtered by ?sessionId=...)
app.get("/api/spans", (req, res) => {
  const sessionId =
    typeof req.query.sessionId === "string" ? req.query.sessionId : undefined;
  res.json({ spans: listSpans(sessionId) });
});

// 5. Seed realistic demo trace with secret redaction audit
// 5. Seed realistic 4-step web-agent trace with secret redaction audit
app.post("/api/demo/seed", (_req, res) => {
  const sessionId = `demo-session-${crypto.randomBytes(2).toString("hex")}`;
  const baseTime = Date.now();

  const rawSteps = [
    {
      offsetMs: 0,
      method: "initialize",
      durationMs: 42,
      headers: { "content-type": "application/json" },
      request: {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "claude-code", version: "1.0.24" },
        },
      },
      response: {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: { name: "indices-mcp", version: "0.4.0" },
          capabilities: { tools: {} },
        },
      },
    },
    {
      offsetMs: 50,
      method: "tools/list",
      durationMs: 35,
      headers: { "content-type": "application/json" },
      request: {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {},
      },
      response: {
        jsonrpc: "2.0",
        id: 2,
        result: {
          tools: [
            {
              name: "web_navigate",
              description: "Navigate to a target URL in isolated sandbox",
            },
            {
              name: "web_extract",
              description: "Extract structured data from page DOM/network",
            },
          ],
        },
      },
    },
    {
      offsetMs: 95,
      method: "tools/call:web_navigate",
      durationMs: 185,
      headers: {
        "content-type": "application/json",
        authorization: "Bearer sk-indices-live-9876543210abcdef",
      },
      request: {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "web_navigate",
          arguments: {
            url: "https://example.com/pricing",
            waitFor: "networkidle",
          },
        },
      },
      response: {
        jsonrpc: "2.0",
        id: 3,
        result: {
          status: 200,
          finalUrl: "https://example.com/pricing",
          botChallengeBypassed: true,
        },
      },
    },
    {
      offsetMs: 290,
      method: "tools/call:web_extract",
      durationMs: 310,
      headers: { "content-type": "application/json" },
      request: {
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: {
          name: "web_extract",
          arguments: {
            url: "https://example.com/pricing",
            schema: "pricing_tiers",
            api_key: "sk-secret-1234567890",
          },
        },
      },
      response: {
        jsonrpc: "2.0",
        id: 4,
        result: {
          plans: [
            { tier: "Starter", price: "$0/mo" },
            { tier: "Pro", price: "$29/mo" },
          ],
        },
      },
    },
  ];

  const createdSpans: SpanRecord[] = rawSteps.map((step) => {
    const cleanHeaders = redactPayload(step.headers, "headers");
    const cleanReq = redactPayload(step.request, "request");
    const cleanRes = redactPayload(step.response, "response");

    const record: SpanRecord = {
      id: crypto.randomUUID(),
      sessionId,
      method: step.method,
      statusCode: 200,
      isError: false,
      durationMs: step.durationMs,
      startedAt: new Date(baseTime + step.offsetMs).toISOString(),
      requestHeaders: cleanHeaders.sanitized,
      requestBody: cleanReq.sanitized,
      responseBody: cleanRes.sanitized,
      redactedKeys: [
        ...cleanHeaders.redactedPaths,
        ...cleanReq.redactedPaths,
        ...cleanRes.redactedPaths,
      ],
    };

    insertSpan(UPSTREAM_MCP_URL, record);
    return record;
  });

  const lastSpan = createdSpans[createdSpans.length - 1];
  broadcastEvent({ type: "span_created", span: lastSpan });
  res.json({ seeded: lastSpan, sessionId, totalSeeded: createdSpans.length });
});

// 6. Transparent Streamable-HTTP & SSE MCP Proxy
app.all("/mcp", async (req, res) => {
  const start = performance.now();
  const startedAt = new Date().toISOString();
  const sessionId =
    (req.headers["mcp-session-id"] as string) || "default-session";
  const methodLabel = extractMethodLabel(req.method, req.body);

  const forwardHeaders: Record<string, string> = {
    "content-type": req.headers["content-type"] || "application/json",
    accept: req.headers["accept"] || "application/json, text/event-stream",
  };
  if (req.headers["authorization"]) {
    forwardHeaders["authorization"] = req.headers["authorization"];
  }
  if (req.headers["mcp-session-id"]) {
    forwardHeaders["mcp-session-id"] = req.headers["mcp-session-id"] as string;
  }

  const cleanHeaders = redactPayload(forwardHeaders, "headers");
  const cleanReq = redactPayload(req.body, "request");

  try {
    const upstreamRes = await fetch(UPSTREAM_MCP_URL, {
      method: req.method,
      headers: forwardHeaders,
      body: ["GET", "HEAD"].includes(req.method)
        ? undefined
        : JSON.stringify(req.body),
    });

    const upstreamSession = upstreamRes.headers.get("mcp-session-id");
    if (upstreamSession) res.setHeader("mcp-session-id", upstreamSession);

    const contentType =
      upstreamRes.headers.get("content-type") || "application/json";
    res.status(upstreamRes.status);
    res.setHeader("content-type", contentType);

    // Stream chunks directly if upstream sends SSE, while buffering for audit log
    let rawText = "";
    if (upstreamRes.body) {
      const reader = upstreamRes.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunkText = decoder.decode(value, { stream: true });
        rawText += chunkText;
        res.write(value);
      }
      res.end();
    } else {
      rawText = await upstreamRes.text();
      res.send(rawText);
    }

    const durationMs = Math.round(performance.now() - start);
    let parsedResponse: unknown = rawText;
    try {
      parsedResponse = JSON.parse(rawText);
    } catch {
      // Keep raw SSE text if not plain JSON
    }

    const cleanRes = redactPayload(parsedResponse, "response");
    const isError =
      upstreamRes.status >= 400 ||
      Boolean(
        parsedResponse &&
        typeof parsedResponse === "object" &&
        "error" in parsedResponse,
      );

    const record: SpanRecord = {
      id: crypto.randomUUID(),
      sessionId: upstreamSession || sessionId,
      method: methodLabel,
      statusCode: upstreamRes.status,
      isError,
      durationMs,
      startedAt,
      requestHeaders: cleanHeaders.sanitized,
      requestBody: cleanReq.sanitized,
      responseBody: cleanRes.sanitized,
      redactedKeys: [
        ...cleanHeaders.redactedPaths,
        ...cleanReq.redactedPaths,
        ...cleanRes.redactedPaths,
      ],
    };

    insertSpan(UPSTREAM_MCP_URL, record);
    broadcastEvent({ type: "span_created", span: record });
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    const message = err instanceof Error ? err.message : "Upstream error";

    const errorRecord: SpanRecord = {
      id: crypto.randomUUID(),
      sessionId,
      method: methodLabel,
      statusCode: 502,
      isError: true,
      durationMs,
      startedAt,
      requestHeaders: cleanHeaders.sanitized,
      requestBody: cleanReq.sanitized,
      responseBody: { error: message },
      redactedKeys: [...cleanHeaders.redactedPaths, ...cleanReq.redactedPaths],
    };

    insertSpan(UPSTREAM_MCP_URL, errorRecord);
    broadcastEvent({ type: "span_created", span: errorRecord });
    res.status(502).json({ error: "Bad Gateway", detail: message });
  }
});

app.delete("/api/sessions", (_req, res) => {
  clearAllData();
  broadcastEvent({ type: "cleared" });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`[indices-lens] Proxy + API running on http://localhost:${PORT}`);
});
