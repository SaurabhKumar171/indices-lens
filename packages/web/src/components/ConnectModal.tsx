import { useState } from "react";
import { Check, Copy, Plug, X } from "lucide-react";
import { JsonViewer } from "./JsonViewer";

interface ConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConnectModal({ isOpen, onClose }: ConnectModalProps) {
  const [copiedCli, setCopiedCli] = useState(false);

  if (!isOpen) return null;

  const cliCommand =
    "claude mcp add --transport http indices-lens http://localhost:4318/mcp";

  const cursorConfig = {
    mcpServers: {
      "indices-lens": {
        url: "http://localhost:4318/mcp",
        headers: {
          Authorization: "Bearer YOUR_INDICES_API_KEY",
        },
      },
    },
  };

  const handleCopyCli = () => {
    navigator.clipboard.writeText(cliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xl rounded-[2px] border-2 border-[#141413] bg-[#FAF9F6] p-6 shadow-[6px_6px_0_0_#141413]">
        <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
          <div className="flex items-center gap-2">
            <Plug className="h-4 w-4 text-[#E06D44]" />
            <h3 className="font-mono text-sm font-semibold text-[#141413]">
              Connect Agent
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-[2px] p-1 text-[#5C5B57] hover:bg-[#F3F1EC] hover:text-[#141413]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs text-[#5C5B57]">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="font-mono font-semibold text-[#141413]">
                Claude Code
              </p>
              <button
                onClick={handleCopyCli}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]"
              >
                {copiedCli ? (
                  <Check className="h-3 w-3 text-[#1E7E53]" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedCli ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-[2px] border border-[#E2DFD7] bg-[#FFFFFF] p-3 font-mono text-[#141413]">
              {cliCommand}
            </pre>
          </div>

          <div>
            <p className="mb-1.5 font-mono font-semibold text-[#141413]">
              Cursor / Claude Desktop (<code className="text-[#C95B34]">mcp.json</code>)
            </p>
            <JsonViewer title="mcp.json" data={cursorConfig} />
          </div>
        </div>
      </div>
    </div>
  );
}
