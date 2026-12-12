import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SpanRecord } from "../types/trace";
import { JsonViewer } from "./JsonViewer";

interface SpanInspectorProps {
  span: SpanRecord | null;
}

type TabKey = "payloads" | "headers" | "audit";

export function SpanInspector({ span }: SpanInspectorProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("payloads");

  if (!span) {
    return (
      <div
        data-tour="inspector"
        className="flex flex-1 items-center justify-center bg-[#FAF9F6] p-8 font-mono text-xs text-[#8A8881]"
      >
        Select a step above to inspect its payload.
      </div>
    );
  }

  return (
    <div
      data-tour="inspector"
      className="flex-1 overflow-y-auto bg-[#FAF9F6] p-5"
    >
      {/* Clean Selected Step Header + Tabs */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-mono text-sm font-semibold text-[#141413]">
            {span.method}
          </h2>
          <span
            className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium ${
              span.isError
                ? "bg-[#B91C1C]/12 text-[#B91C1C]"
                : "bg-[#1E7E53]/12 text-[#1E7E53]"
            }`}
          >
            {span.statusCode}
          </span>
          <span className="font-mono text-xs text-[#8A8881] tabular-nums">
            {span.durationMs} ms
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] p-0.5 font-mono text-xs">
          <button
            onClick={() => setActiveTab("payloads")}
            className={`rounded-[2px] px-3 py-1 transition ${
              activeTab === "payloads"
                ? "bg-[#141413] font-medium text-[#FAF9F6]"
                : "text-[#5C5B57] hover:text-[#141413]"
            }`}
          >
            Payload
          </button>
          <button
            onClick={() => setActiveTab("headers")}
            className={`rounded-[2px] px-3 py-1 transition ${
              activeTab === "headers"
                ? "bg-[#141413] font-medium text-[#FAF9F6]"
                : "text-[#5C5B57] hover:text-[#141413]"
            }`}
          >
            Headers
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`rounded-[2px] px-3 py-1 transition ${
              activeTab === "audit"
                ? "bg-[#141413] font-medium text-[#FAF9F6]"
                : "text-[#5C5B57] hover:text-[#141413]"
            }`}
          >
            Secrets ({span.redactedKeys.length})
          </button>
        </div>
      </div>

      {activeTab === "payloads" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <JsonViewer title="Request" data={span.requestBody} />
          <JsonViewer title="Response" data={span.responseBody} />
        </div>
      )}

      {activeTab === "headers" && (
        <JsonViewer title="Headers" data={span.requestHeaders} />
      )}

      {activeTab === "audit" && (
        <div className="rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] p-4">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#141413]">
            <ShieldCheck className="h-4 w-4 text-[#E06D44]" />
            Scrubbed Keys
          </div>
          {span.redactedKeys.length === 0 ? (
            <p className="mt-2 font-mono text-xs text-[#8A8881]">
              None detected in this step.
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {span.redactedKeys.map((path) => (
                <li
                  key={path}
                  className="flex items-center justify-between rounded-[2px] border border-[#E2DFD7] bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs"
                >
                  <span className="text-[#141413]">{path}</span>
                  <span className="font-medium text-[#C95B34]">[REDACTED]</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
