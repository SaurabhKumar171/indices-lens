import { CheckCircle2, XCircle } from "lucide-react";
import { SpanRecord } from "../types/trace";

interface WaterfallTimelineProps {
  spans: SpanRecord[];
  selectedSpanId: string | null;
  onSelectSpan: (span: SpanRecord) => void;
}

export function WaterfallTimeline({
  spans,
  selectedSpanId,
  onSelectSpan,
}: WaterfallTimelineProps) {
  const totalDuration = spans.reduce((acc, s) => acc + s.durationMs, 0);
  const scaleDenominator = Math.max(totalDuration, 1);
  const totalRedacted = spans.reduce(
    (acc, s) => acc + s.redactedKeys.length,
    0,
  );
  const successCount = spans.filter((s) => !s.isError).length;

  let runningOffset = 0;
  const waterfallItems = spans.map((span, index) => {
    const startOffsetMs = runningOffset;
    runningOffset += span.durationMs;

    const rawLeftPct = (startOffsetMs / scaleDenominator) * 100;
    const rawWidthPct = (span.durationMs / scaleDenominator) * 100;

    const widthPct = Math.max(3, Math.min(100, rawWidthPct));
    const leftPct = Math.min(rawLeftPct, 100 - widthPct);

    return {
      span,
      index,
      startOffsetMs,
      leftPct,
      widthPct,
    };
  });

  return (
    <div
      data-tour="waterfall"
      className="border-b border-[#E2DFD7] bg-[#FFFFFF] p-5"
    >
      {/* Compact 3-Metric Strip */}
      <div className="mb-5 grid grid-cols-3 divide-x divide-[#E2DFD7] rounded-[2px] border border-[#E2DFD7] bg-[#FAF9F6]">
        <div className="px-4 py-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#8A8881]">
            Total Time
          </div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#141413] tabular-nums">
            {totalDuration}{" "}
            <span className="text-xs font-normal text-[#8A8881]">ms</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#8A8881]">
            Success
          </div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#141413] tabular-nums">
            {spans.length
              ? `${Math.round((successCount / spans.length) * 100)}%`
              : "—"}
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#8A8881]">
            Secrets Scrubbed
          </div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#E06D44] tabular-nums">
            {totalRedacted}
          </div>
        </div>
      </div>

      {/* Minimal Waterfall Axis */}
      <div className="mb-2 grid grid-cols-[230px_1fr_70px] items-center gap-4 px-3 font-mono text-[11px] text-[#8A8881]">
        <span>Step</span>
        <div className="flex items-center justify-between tabular-nums">
          <span>0ms</span>
          <span>{totalDuration}ms</span>
        </div>
        <span className="text-right">Time</span>
      </div>

      {/* Clean Staggered Rows */}
      <div className="space-y-1.5">
        {waterfallItems.map(({ span, index, startOffsetMs, leftPct, widthPct }) => {
          const isSelected = span.id === selectedSpanId;

          return (
            <button
              key={span.id}
              onClick={() => onSelectSpan(span)}
              className={`relative grid w-full grid-cols-[230px_1fr_70px] items-center gap-4 rounded-[2px] border px-3 py-2 text-left transition ${
                isSelected
                  ? "border-[#141413] bg-[#FAF9F6] shadow-[2px_2px_0_0_#141413]"
                  : "border-[#E2DFD7]/80 bg-[#FFFFFF] hover:border-[#141413]/40 hover:bg-[#FAF9F6]/60"
              }`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-[3px] bg-[#E06D44]"
                />
              )}

              <div className="flex items-center gap-2 overflow-hidden">
                <span className="font-mono text-[11px] text-[#8A8881] tabular-nums">
                  {index + 1}.
                </span>
                {span.isError ? (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1E7E53]" />
                )}
                <span
                  className={`truncate font-mono text-xs ${
                    isSelected
                      ? "font-semibold text-[#141413]"
                      : "font-medium text-[#5C5B57]"
                  }`}
                >
                  {span.method}
                </span>
              </div>

              <div
                title={`+${startOffsetMs}ms`}
                className="relative h-2 w-full overflow-hidden rounded-[1px] bg-[#F3F1EC]"
              >
                <div
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                  }}
                  className={`absolute top-0 h-full transition-all duration-300 ${
                    span.isError ? "bg-[#B91C1C]" : "bg-[#E06D44]"
                  }`}
                />
              </div>

              <div
                className={`text-right font-mono text-xs tabular-nums ${
                  isSelected
                    ? "font-semibold text-[#141413]"
                    : "text-[#5C5B57]"
                }`}
              >
                {span.durationMs} ms
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
