import { useEffect, useState } from "react";
import { useTraceStream } from "./hooks/useTraceStream";
import { Header } from "./components/Header";
import { SessionSidebar } from "./components/SessionSidebar";
import { WaterfallTimeline } from "./components/WaterfallTimeline";
import { SpanInspector } from "./components/SpanInspector";
import { ConnectModal } from "./components/ConnectModal";
import { DEMO_TOUR_STEPS, DemoTour } from "./components/DemoTour";

const TOUR_STORAGE_KEY = "indices_lens_demo_tour_seen_v1";

export default function App() {
  const {
    sessions,
    selectedSessionId,
    setSelectedSessionId,
    spans,
    selectedSpan,
    setSelectedSpan,
    upstreamUrl,
    isLive,
    isSeeding,
    seedDemo,
    refresh,
  } = useTraceStream();

  const [connectOpen, setConnectOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(TOUR_STORAGE_KEY);
    } catch {
      return true;
    }
  });
  const [tourStep, setTourStep] = useState(0);

  // Keyboard support: Escape skips tour, Right/Left arrows step through
  useEffect(() => {
    if (!tourOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismissTour();
      } else if (e.key === "ArrowRight") {
        setTourStep((prev) =>
          prev < DEMO_TOUR_STEPS.length - 1 ? prev + 1 : prev,
        );
      } else if (e.key === "ArrowLeft") {
        setTourStep((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [tourOpen]);

  const dismissTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleStartTour = () => {
    setTourStep(0);
    setTourOpen(true);
  };

  const handleExportAudit = () => {
    if (!selectedSessionId || spans.length === 0) return;
    const bundle = {
      exportedAt: new Date().toISOString(),
      sessionId: selectedSessionId,
      upstreamUrl,
      spans,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedSessionId}-audit.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#FAF9F6] text-[#141413]">
      <Header
        upstreamUrl={upstreamUrl}
        isLive={isLive}
        isSeeding={isSeeding}
        canExport={spans.length > 0}
        onSeed={seedDemo}
        onRefresh={refresh}
        onOpenConnect={() => setConnectOpen(true)}
        onExport={handleExportAudit}
        onStartTour={handleStartTour}
      />

      <div className="flex flex-1 overflow-hidden">
        <SessionSidebar
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          onSelectSession={setSelectedSessionId}
        />

        <main className="flex flex-1 flex-col overflow-hidden">
          {spans.length > 0 && (
            <WaterfallTimeline
              spans={spans}
              selectedSpanId={selectedSpan?.id ?? null}
              onSelectSpan={setSelectedSpan}
            />
          )}
          <SpanInspector span={selectedSpan} />
        </main>
      </div>

      <ConnectModal
        isOpen={connectOpen}
        onClose={() => setConnectOpen(false)}
      />

      <DemoTour
        isOpen={tourOpen}
        stepIndex={tourStep}
        steps={DEMO_TOUR_STEPS}
        onNext={() =>
          setTourStep((prev) =>
            Math.min(DEMO_TOUR_STEPS.length - 1, prev + 1),
          )
        }
        onPrev={() => setTourStep((prev) => Math.max(0, prev - 1))}
        onSkip={dismissTour}
        onFinish={dismissTour}
      />
    </div>
  );
}
