import { Compass, Download, Play, Plug, RefreshCw } from "lucide-react";

interface HeaderProps {
  upstreamUrl: string;
  isLive: boolean;
  isSeeding: boolean;
  canExport: boolean;
  onSeed: () => void;
  onRefresh: () => void;
  onOpenConnect: () => void;
  onExport: () => void;
  onStartTour: () => void;
}

function IndicesMark() {
  return (
    <div
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border-2 border-[#141413] bg-[#E06D44] text-[#141413] shadow-[2px_2px_0_0_#141413]"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="square"
      >
        <path d="M9 5H6v14h3" />
        <path d="M15 5h3v14h-3" />
        <path d="M10.5 6v12" />
        <path d="M13.5 6v12" />
      </svg>
    </div>
  );
}

export function Header({
  upstreamUrl,
  isLive,
  isSeeding,
  canExport,
  onSeed,
  onRefresh,
  onOpenConnect,
  onExport,
  onStartTour,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E2DFD7] bg-[#FAF9F6] px-6 py-3">
      {/* Left: Clean Brand + Status */}
      <div className="flex items-center gap-3.5">
        <IndicesMark />
        <div className="flex items-baseline gap-1.5 font-mono">
          <span className="text-[15px] font-bold tracking-tight text-[#141413]">
            Indices
          </span>
          <span className="text-xs text-[#8A8881]">/</span>
          <span className="text-[14px] font-medium text-[#5C5B57]">lens</span>
        </div>

        <span
          title={`Proxy listening at localhost:4318/mcp -> ${upstreamUrl}`}
          className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium ${
            isLive
              ? "border-[#1E7E53]/30 bg-[#1E7E53]/10 text-[#1E7E53]"
              : "border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLive ? "animate-pulse bg-[#1E7E53]" : "bg-[#B45309]"
            }`}
          />
          {isLive ? "Live" : "Offline"}
        </span>
      </div>

      {/* Right: Actions + Replay Walkthrough */}
      <div className="flex items-center gap-2">
        <button
          data-tour="connect-btn"
          onClick={onOpenConnect}
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#141413] bg-[#141413] px-3.5 py-1.5 font-mono text-xs font-medium text-[#FAF9F6] shadow-[2px_2px_0_0_#E06D44] transition hover:bg-[#262624] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
        >
          <Plug className="h-3.5 w-3.5 text-[#E06D44]" />
          Connect Agent
        </button>

        <button
          onClick={onStartTour}
          title="Replay step-by-step interactive walkthrough"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-medium text-[#141413] transition hover:border-[#141413]"
        >
          <Compass className="h-3.5 w-3.5 text-[#E06D44]" />
          Guide
        </button>

        <button
          onClick={onSeed}
          disabled={isSeeding}
          title="Generate a sample trace"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-medium text-[#5C5B57] transition hover:border-[#141413] hover:text-[#141413] disabled:opacity-50"
        >
          <Play className="h-3 w-3 text-[#E06D44]" />
          {isSeeding ? "Loading..." : "Sample"}
        </button>

        <button
          onClick={onExport}
          disabled={!canExport}
          title="Export session JSON"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-medium text-[#5C5B57] transition hover:border-[#141413] hover:text-[#141413] disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>

        <button
          onClick={onRefresh}
          title="Refresh"
          className="inline-flex items-center justify-center rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] p-1.5 text-[#5C5B57] transition hover:border-[#141413] hover:text-[#141413]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
