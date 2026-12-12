import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";

export interface TourStep {
  id: string;
  targetSelector: string;
  title: string;
  whatItMeans: string;
  whatToDo: string;
  placement?: "bottom" | "right" | "top" | "left";
}

export const DEMO_TOUR_STEPS: TourStep[] = [
  {
    id: "sessions",
    targetSelector: '[data-tour="sessions"]',
    title: "1. Agent Sessions",
    whatItMeans:
      "Each card represents one complete run of your coding agent (like Claude Code or Cursor).",
    whatToDo:
      "Click any session in this sidebar to load its recorded MCP tool calls.",
    placement: "right",
  },
  {
    id: "waterfall",
    targetSelector: '[data-tour="waterfall"]',
    title: "2. Execution Timeline",
    whatItMeans:
      "Shows the exact order and speed (in ms) of every tool call your agent made.",
    whatToDo:
      "Click any step bar to inspect what arguments were sent and how long it took.",
    placement: "bottom",
  },
  {
    id: "inspector",
    targetSelector: '[data-tour="inspector"]',
    title: "3. Payload & Secret Inspector",
    whatItMeans:
      "Displays the raw Request & Response JSON with API keys automatically scrubbed.",
    whatToDo:
      "Switch between Payload, Headers, and Secrets tabs to verify data or debug errors.",
    placement: "top",
  },
  {
    id: "connect",
    targetSelector: '[data-tour="connect-btn"]',
    title: "4. Connect Your Agent",
    whatItMeans:
      "Routes your local MCP traffic through Indices Lens (localhost:4318/mcp).",
    whatToDo:
      "Click Connect Agent to copy the 1-line setup command for your editor or CLI.",
    placement: "bottom",
  },
];

interface DemoTourProps {
  isOpen: boolean;
  stepIndex: number;
  steps: TourStep[];
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

export function DemoTour({
  isOpen,
  stepIndex,
  steps,
  onNext,
  onPrev,
  onSkip,
  onFinish,
}: DemoTourProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const currentStep = steps[stepIndex];

  useEffect(() => {
    if (!isOpen || !currentStep) return;

    const updateRect = () => {
      const el = document.querySelector(currentStep.targetSelector);
      if (el) {
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    const timer = setInterval(updateRect, 250);

    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
      clearInterval(timer);
    };
  }, [isOpen, currentStep]);

  if (!isOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // Calculate safe viewport position for the coachmark card
  const getCardStyle = (): React.CSSProperties => {
    const cardWidth = 340;
    const cardHeight = 235;
    const gap = 16;

    if (!rect) {
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let top = rect.bottom + gap;
    let left = rect.left;

    if (currentStep.placement === "right") {
      top = Math.min(Math.max(16, rect.top + 24), vh - cardHeight - 16);
      left = Math.min(rect.right + gap, vw - cardWidth - 16);
    } else if (currentStep.placement === "top") {
      top = Math.max(16, rect.top - cardHeight - gap);
      left = Math.min(Math.max(16, rect.left + 24), vw - cardWidth - 16);
    } else {
      // bottom
      top = Math.min(rect.bottom + gap, vh - cardHeight - 16);
      left = Math.min(
        Math.max(16, rect.right - cardWidth),
        vw - cardWidth - 16,
      );
      if (currentStep.id === "waterfall") {
        left = Math.min(Math.max(16, rect.left + 24), vw - cardWidth - 16);
      }
    }

    return { top: `${top}px`, left: `${left}px` };
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Spotlight Cutout Frame around target element */}
      {rect ? (
        <div
          aria-hidden="true"
          style={{
            top: `${Math.max(0, rect.top - 4)}px`,
            left: `${Math.max(0, rect.left - 4)}px`,
            width: `${rect.width + 8}px`,
            height: `${rect.height + 8}px`,
            boxShadow: "0 0 0 9999px rgba(20, 20, 19, 0.55)",
          }}
          className="fixed rounded-[3px] border-2 border-[#E06D44] transition-all duration-200"
        />
      ) : (
        <div className="fixed inset-0 bg-[#141413]/55" />
      )}

      {/* Interactive Coachmark Card */}
      <div
        role="dialog"
        aria-label={currentStep.title}
        style={getCardStyle()}
        className="pointer-events-auto fixed w-[340px] rounded-[2px] border-2 border-[#141413] bg-[#FAF9F6] p-4 shadow-[6px_6px_0_0_#141413] transition-all duration-200"
      >
        {/* Top Row: Step Counter + Skip */}
        <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#E06D44]">
            <Compass className="h-3.5 w-3.5" />
            <span>
              Guide {stepIndex + 1} of {steps.length}
            </span>
          </div>

          <button
            onClick={onSkip}
            className="inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#5C5B57] transition hover:bg-[#F3F1EC] hover:text-[#141413]"
          >
            Skip demo
            <X className="h-3 w-3" />
          </button>
        </div>

        {/* Title + Clear Meaning & Action */}
        <div className="mt-3 space-y-2.5">
          <h3 className="font-mono text-sm font-bold text-[#141413]">
            {currentStep.title}
          </h3>

          <div className="rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] p-2.5 text-xs leading-relaxed">
            <p className="text-[#141413]">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8A8881]">
                What it means:{" "}
              </span>
              {currentStep.whatItMeans}
            </p>
            <p className="mt-1.5 border-t border-[#E2DFD7]/70 pt-1.5 text-[#5C5B57]">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E06D44]">
                What to do:{" "}
              </span>
              {currentStep.whatToDo}
            </p>
          </div>
        </div>

        {/* Progress Dots + Navigation Buttons */}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {steps.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-[1px] transition-all ${
                  idx === stepIndex
                    ? "w-4 bg-[#E06D44]"
                    : idx < stepIndex
                      ? "w-1.5 bg-[#141413]"
                      : "w-1.5 bg-[#D6D2C8]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                onClick={onPrev}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs font-medium text-[#5C5B57] transition hover:border-[#141413] hover:text-[#141413]"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                onClick={onFinish}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#141413] bg-[#E06D44] px-3 py-1 font-mono text-xs font-semibold text-[#141413] shadow-[2px_2px_0_0_#141413] transition hover:bg-[#C95B34] hover:text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Done
              </button>
            ) : (
              <button
                onClick={onNext}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#141413] bg-[#141413] px-3 py-1 font-mono text-xs font-medium text-[#FAF9F6] shadow-[2px_2px_0_0_#E06D44] transition hover:bg-[#262624]"
              >
                Continue
                <ArrowRight className="h-3 w-3 text-[#E06D44]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
