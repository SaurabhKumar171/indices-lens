const SENSITIVE_KEYS =
  /password|secret|token|api_key|apikey|bearer|cookie|credential|authorization|session/i;

const TOKEN_PATTERN = /(Bearer\s+)[A-Za-z0-9\-._~+/]+=*|sk-[A-Za-z0-9]{12,}/gi;

export interface RedactionResult<T = unknown> {
  sanitized: T;
  redactedPaths: string[];
}

export function redactPayload<T = unknown>(
  value: T,
  prefix = "",
): RedactionResult<T> {
  const redactedPaths: string[] = [];

  function walk(node: unknown, path: string): unknown {
    if (typeof node === "string") {
      if (TOKEN_PATTERN.test(node)) {
        TOKEN_PATTERN.lastIndex = 0;
        redactedPaths.push(path || "value");
        return node.replace(TOKEN_PATTERN, "$1[REDACTED]");
      }
      return node;
    }

    if (Array.isArray(node)) {
      return node.map((item, idx) => walk(item, `${path}[${idx}]`));
    }

    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        const currentPath = path ? `${path}.${k}` : k;
        if (SENSITIVE_KEYS.test(k)) {
          redactedPaths.push(currentPath);
          out[k] = "[REDACTED]";
        } else {
          out[k] = walk(v, currentPath);
        }
      }
      return out;
    }

    return node;
  }

  return {
    sanitized: walk(value, prefix) as T,
    redactedPaths,
  };
}
