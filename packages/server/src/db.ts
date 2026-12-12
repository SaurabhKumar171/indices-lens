import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const DB_PATH =
  process.env.DB_PATH || path.resolve(process.cwd(), "indices-lens.db");
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    upstream_url TEXT NOT NULL,
    started_at TEXT NOT NULL,
    last_activity_at TEXT NOT NULL,
    total_spans INTEGER NOT NULL DEFAULT 0,
    error_count INTEGER NOT NULL DEFAULT 0,
    redacted_count INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS spans (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    method TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    is_error INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    request_headers TEXT NOT NULL,
    request_body TEXT,
    response_body TEXT,
    redacted_keys TEXT NOT NULL DEFAULT '[]'
  );
`);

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

export function insertSpan(upstreamUrl: string, span: SpanRecord): void {
  db.exec("BEGIN");
  try {
    db.prepare(
      `
      INSERT INTO sessions (id, upstream_url, started_at, last_activity_at, total_spans, error_count, redacted_count)
      VALUES (?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        last_activity_at = excluded.last_activity_at,
        total_spans = sessions.total_spans + 1,
        error_count = sessions.error_count + excluded.error_count,
        redacted_count = sessions.redacted_count + excluded.redacted_count
    `,
    ).run(
      span.sessionId,
      upstreamUrl,
      span.startedAt,
      span.startedAt,
      span.isError ? 1 : 0,
      span.redactedKeys.length,
    );

    db.prepare(
      `
      INSERT INTO spans (
        id, session_id, method, status_code, is_error, duration_ms, started_at,
        request_headers, request_body, response_body, redacted_keys
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      span.id,
      span.sessionId,
      span.method,
      span.statusCode,
      span.isError ? 1 : 0,
      span.durationMs,
      span.startedAt,
      JSON.stringify(span.requestHeaders),
      JSON.stringify(span.requestBody ?? null),
      JSON.stringify(span.responseBody ?? null),
      JSON.stringify(span.redactedKeys),
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function listSessions() {
  return db
    .prepare("SELECT * FROM sessions ORDER BY last_activity_at DESC")
    .all();
}

export function listSpans(sessionId?: string): SpanRecord[] {
  const rows = sessionId
    ? db
        .prepare(
          "SELECT * FROM spans WHERE session_id = ? ORDER BY started_at ASC",
        )
        .all(sessionId)
    : db
        .prepare("SELECT * FROM spans ORDER BY started_at DESC LIMIT 100")
        .all();

  return rows.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    sessionId: String(r.session_id),
    method: String(r.method),
    statusCode: Number(r.status_code),
    isError: Boolean(r.is_error),
    durationMs: Number(r.duration_ms),
    startedAt: String(r.started_at),
    requestHeaders: JSON.parse(String(r.request_headers)),
    requestBody: JSON.parse(String(r.request_body)),
    responseBody: JSON.parse(String(r.response_body)),
    redactedKeys: JSON.parse(String(r.redacted_keys)),
  }));
}

export function clearAllData(): void {
  db.exec(`
    DELETE FROM spans;
    DELETE FROM sessions;
  `);
}
