export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "indices-lens API",
    version: "0.1.0",
    description:
      "Local-first telemetry, secret-redacted audit trail, and Streamable-HTTP MCP proxy API.",
  },
  servers: [
    {
      url: "http://localhost:4318",
      description: "Local development server",
    },
  ],
  tags: [
    { name: "System", description: "Health & live event stream endpoints" },
    { name: "Telemetry", description: "Recorded MCP sessions and spans" },
    { name: "Demo", description: "Sample data utilities" },
    { name: "Proxy", description: "Streamable-HTTP MCP forwarding endpoint" },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Check proxy health and upstream target",
        responses: {
          "200": {
            description: "Server status",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    upstream: {
                      type: "string",
                      example: "https://mcp.indices.io",
                    },
                    recordedSpans: { type: "integer", example: 3 },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/sessions": {
      get: {
        tags: ["Telemetry"],
        summary: "List all recorded MCP sessions",
        responses: {
          "200": {
            description: "Grouped session summaries",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    sessions: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          upstream_url: { type: "string" },
                          started_at: { type: "string", format: "date-time" },
                          last_activity_at: {
                            type: "string",
                            format: "date-time",
                          },
                          total_spans: { type: "integer" },
                          error_count: { type: "integer" },
                          redacted_count: { type: "integer" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/spans": {
      get: {
        tags: ["Telemetry"],
        summary: "List captured MCP spans (optionally filtered by session)",
        parameters: [
          {
            name: "sessionId",
            in: "query",
            required: false,
            schema: { type: "string" },
            description: "Filter spans by Mcp-Session-Id",
          },
        ],
        responses: {
          "200": {
            description: "List of redacted span records",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    spans: {
                      type: "array",
                      items: { $ref: "#/components/schemas/SpanRecord" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/demo/seed": {
      post: {
        tags: ["Demo"],
        summary: "Seed a sample web-agent trace with redacted credentials",
        responses: {
          "200": {
            description: "Seeded span object",
          },
        },
      },
    },
    "/api/events": {
      get: {
        tags: ["System"],
        summary: "Subscribe to live span events via Server-Sent Events (SSE)",
        responses: {
          "200": {
            description: "text/event-stream pushing span_created events",
            content: {
              "text/event-stream": {
                schema: { type: "string" },
              },
            },
          },
        },
      },
    },
    "/mcp": {
      post: {
        tags: ["Proxy"],
        summary: "Forward JSON-RPC 2.0 MCP request to upstream server",
        parameters: [
          {
            name: "Authorization",
            in: "header",
            required: false,
            schema: { type: "string", example: "Bearer sk-..." },
          },
          {
            name: "Mcp-Session-Id",
            in: "header",
            required: false,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                example: {
                  jsonrpc: "2.0",
                  id: 1,
                  method: "initialize",
                  params: {
                    protocolVersion: "2024-11-05",
                    capabilities: {},
                    clientInfo: { name: "swagger-test", version: "1.0.0" },
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Upstream MCP JSON or SSE response" },
          "401": { description: "Upstream authentication required" },
          "502": { description: "Upstream gateway unreachable" },
        },
      },
    },
  },
  components: {
    schemas: {
      SpanRecord: {
        type: "object",
        properties: {
          id: { type: "string" },
          sessionId: { type: "string" },
          method: { type: "string", example: "tools/call:web_extract" },
          statusCode: { type: "integer", example: 200 },
          isError: { type: "boolean", example: false },
          durationMs: { type: "integer", example: 342 },
          startedAt: { type: "string", format: "date-time" },
          requestHeaders: { type: "object" },
          requestBody: { type: "object", nullable: true },
          responseBody: { type: "object", nullable: true },
          redactedKeys: {
            type: "array",
            items: { type: "string" },
            example: [
              "headers.authorization",
              "request.params.arguments.api_key",
            ],
          },
        },
      },
    },
  },
};
