export interface SessionSummary {
  id: string;
  upstream_url: string;
  started_at: string;
  last_activity_at: string;
  total_spans: number;
  error_count: number;
  redacted_count: number;
}

export interface SpanRecord {
  id: string;
  sessionId: string;
  method: string;
  statusCode: number;
  isError: boolean;
  durationMs: number;
  startedAt: string;
  requestHeaders: Record<string, unknown>;
  requestBody: unknown;
  responseBody: unknown;
  redactedKeys: string[];
}
