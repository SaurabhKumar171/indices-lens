import { AlertCircle, ShieldCheck } from "lucide-react";
import { SessionSummary } from "../types/trace";

interface SessionSidebarProps {
  sessions: SessionSummary[];
  selectedSessionId: string | null;
  onSelectSession: (id: string) => void;
}

export function SessionSidebar({
  sessions,
  selectedSessionId,
  onSelectSession,
}: SessionSidebarProps) {
  return (
    <aside
      data-tour="sessions"
      className="flex w-72 shrink-0 flex-col border-r border-[#E2DFD7] bg-[#F3F1EC]/60"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E2DFD7] px-4 py-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57]">
          Sessions
        </span>
        <span
          aria-hidden="true"
          className="flex-1 border-b border-dotted border-[#C9C4B8]"
        />
        <span className="font-mono text-[11px] font-semibold text-[#141413] tabular-nums">
          {sessions.length}
        </span>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {sessions.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[#C9C4B8] bg-[#FFFFFF] p-4 text-center">
            <p className="font-mono text-xs font-medium text-[#141413]">
              No sessions yet
            </p>
            <p className="mt-1 text-[11px] text-[#5C5B57]">
              Click <strong>Connect Agent</strong> or <strong>Sample</strong>.
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const active = session.id === selectedSessionId;
            return (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`relative w-full rounded-[2px] border p-3 text-left transition ${
                  active
                    ? "border-[#141413] bg-[#FFFFFF] shadow-[2px_2px_0_0_#141413]"
                    : "border-[#E2DFD7] bg-[#FFFFFF]/80 hover:border-[#141413]/40 hover:bg-[#FFFFFF]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-[3px] bg-[#E06D44]"
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate font-mono text-xs ${
                      active
                        ? "font-semibold text-[#141413]"
                        : "font-medium text-[#5C5B57]"
                    }`}
                  >
                    {session.id}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#8A8881] tabular-nums">
                    {session.total_spans} steps
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[#8A8881] tabular-nums">
                    {new Date(session.last_activity_at).toLocaleTimeString()}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {session.redacted_count > 0 && (
                      <span
                        title="Secrets masked"
                        className="inline-flex items-center gap-1 rounded-[2px] bg-[#E06D44]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#C95B34]"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {session.redacted_count}
                      </span>
                    )}

                    {session.error_count > 0 && (
                      <span
                        title="Errors"
                        className="inline-flex items-center gap-1 rounded-[2px] bg-[#B91C1C]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B91C1C]"
                      >
                        <AlertCircle className="h-3 w-3" />
                        {session.error_count}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
