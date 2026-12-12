import { useCallback, useEffect, useState } from "react";
import { SessionSummary, SpanRecord } from "../types/trace";

export function useTraceStream() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [spans, setSpans] = useState<SpanRecord[]>([]);
  const [selectedSpan, setSelectedSpan] = useState<SpanRecord | null>(null);
  const [upstreamUrl, setUpstreamUrl] = useState<string>("checking...");
  const [isLive, setIsLive] = useState<boolean>(false);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/sessions");
    const data = await res.json();
    const list: SessionSummary[] = data.sessions || [];
    setSessions(list);
    setSelectedSessionId((prev) => prev || (list[0]?.id ?? null));
  }, []);

  const loadSpans = useCallback(async (sessionId: string | null) => {
    if (!sessionId) {
      setSpans([]);
      setSelectedSpan(null);
      return;
    }
    const res = await fetch(
      `/api/spans?sessionId=${encodeURIComponent(sessionId)}`,
    );
    const data = await res.json();
    const list: SpanRecord[] = data.spans || [];
    setSpans(list);
    setSelectedSpan((prev) => {
      if (prev && list.some((s) => s.id === prev.id)) return prev;
      return list[0] ?? null;
    });
  }, []);

  const seedDemo = useCallback(async () => {
    setIsSeeding(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      await loadSessions();
      if (data.seeded?.sessionId) {
        setSelectedSessionId(data.seeded.sessionId);
        await loadSpans(data.seeded.sessionId);
        setSelectedSpan(data.seeded);
      }
    } finally {
      setIsSeeding(false);
    }
  }, [loadSessions, loadSpans]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setUpstreamUrl(d.upstream || "https://mcp.indices.io"))
      .catch(() => setUpstreamUrl("offline"));

    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    loadSpans(selectedSessionId);
  }, [selectedSessionId, loadSpans]);

  useEffect(() => {
    const es = new EventSource("/api/events");
    es.onopen = () => setIsLive(true);
    es.onerror = () => setIsLive(false);
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === "span_created") {
          loadSessions();
          if (parsed.span?.sessionId === selectedSessionId) {
            loadSpans(selectedSessionId);
          }
        }
      } catch {
        // Ignore keep-alive
      }
    };
    return () => es.close();
  }, [loadSessions, loadSpans, selectedSessionId]);

  return {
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
    refresh: () => {
      loadSessions();
      loadSpans(selectedSessionId);
    },
  };
}
