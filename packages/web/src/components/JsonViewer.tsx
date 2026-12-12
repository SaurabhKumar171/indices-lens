import { Fragment, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

interface JsonViewerProps {
  title: string;
  data: unknown;
}

function highlightJsonLine(line: string) {
  const tokenRegex =
    /("(?:\u[a-fA-F0-9]{4}|\[^u]|[^\"])*"(?=\s*:))|("(?:\u[a-fA-F0-9]{4}|\[^u]|[^\"])*")|(true|false|null)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <span key={`p-${lastIndex}`} className="text-[#8A8881]">
          {line.slice(lastIndex, match.index)}
        </span>,
      );
    }

    if (match[1]) {
      nodes.push(
        <span key={`k-${match.index}`} className="font-semibold text-[#141413]">
          {match[1]}
        </span>,
      );
    } else if (match[2]) {
      const isRedacted = match[2].includes("REDACTED");
      nodes.push(
        <span
          key={`s-${match.index}`}
          className={
            isRedacted
              ? "rounded-[2px] bg-[#E06D44]/15 px-1 font-medium text-[#C95B34]"
              : "text-[#1E7E53]"
          }
        >
          {match[2]}
        </span>,
      );
    } else if (match[3]) {
      nodes.push(
        <span key={`b-${match.index}`} className="font-medium text-[#4338CA]">
          {match[3]}
        </span>,
      );
    } else if (match[4]) {
      nodes.push(
        <span key={`n-${match.index}`} className="font-medium text-[#C95B34]">
          {match[4]}
        </span>,
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(
      <span key={`end-${lastIndex}`} className="text-[#8A8881]">
        {line.slice(lastIndex)}
      </span>,
    );
  }

  return nodes;
}

export function JsonViewer({ title, data }: JsonViewerProps) {
  const [copied, setCopied] = useState(false);

  const formatted = useMemo(() => {
    const raw = JSON.stringify(data, null, 2);
    return raw ?? "null";
  }, [data]);

  const lines = useMemo(() => formatted.split("\n"), [formatted]);

  const handleCopy = () => {
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="overflow-hidden rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF]">
      <div className="flex items-center justify-between border-b border-[#E2DFD7] bg-[#F3F1EC]/60 px-3.5 py-2">
        <span className="font-mono text-xs font-semibold text-[#141413]">
          {title}
        </span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#5C5B57] transition hover:border-[#141413] hover:text-[#141413]"
        >
          {copied ? (
            <Check className="h-3 w-3 text-[#1E7E53]" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="max-h-72 overflow-auto bg-[#FAF9F6]/50 py-2.5 font-mono text-[12.5px] leading-[1.6]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-[#F3F1EC]/60">
                <td className="w-9 select-none pr-3 text-right align-top text-[11px] text-[#8A8881] tabular-nums">
                  {idx + 1}
                </td>
                <td className="whitespace-pre pr-4 text-[#141413]">
                  <Fragment>{highlightJsonLine(line)}</Fragment>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
