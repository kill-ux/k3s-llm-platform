"use client";

import { useState, useRef, useEffect, type SubmitEvent, type KeyboardEvent } from "react";

type Role = "user" | "assistant";

interface Message {
  role: Role;
  content: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendText(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    const history: Message[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const parsed = JSON.parse(line) as { message?: { content?: string } };
          const chunk = parsed.message?.content ?? "";
          setMessages((prev) => {
            if (prev.length === 0) return prev;
            const copy = [...prev];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + chunk };
            return copy;
          });
        }
      }
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : String(err);
      setMessages((prev) => {
        if (prev.length === 0) {
          return [{ role: "assistant", content: `Error: ${detail}` }];
        }
        const copy = [...prev];
        copy[copy.length - 1] = { role: "assistant", content: `Error: ${detail}` };
        return copy;
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    await sendText(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendText(input);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#09090b",
        color: "#fafafa",
        display: "flex",
        flexDirection: "column",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          background: "rgba(9, 9, 11, 0.85)",
          backdropFilter: "blur(8px)",
          padding: "14px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>qwen2.5:0.5b</span>
          <span style={{ fontSize: 12, color: "#71717a" }}>• Local</span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => !loading && setMessages([])}
            disabled={loading}
            style={{
              fontSize: 13,
              color: "#a1a1aa",
              background: "transparent",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              padding: "4px 8px",
            }}
          >
            New chat
          </button>
        )}
      </header>

      {/* Main Feed */}
      <main
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 680,
          margin: "0 auto",
          padding: "24px 20px 120px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {messages.length === 0 ? (
          <div style={{ margin: "auto", textAlign: "center", paddingBottom: 60 }}>
            <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em", margin: "0 0 8px" }}>
              What can I help with?
            </h1>
            <p style={{ margin: 0, fontSize: 14, color: "#71717a" }}>
              Running locally via Ollama
            </p>
          </div>
        ) : (
          messages.map((m, i) => {
            const isUser = m.role === "user";
            const isThinking = !isUser && !m.content && loading && i === messages.length - 1;

            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: isUser ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    maxWidth: isUser ? "75%" : "100%",
                    padding: isUser ? "10px 16px" : "2px 0",
                    borderRadius: isUser ? 20 : 0,
                    background: isUser ? "#18181b" : "transparent",
                    border: isUser ? "1px solid #27272a" : "none",
                    color: "#f4f4f5",
                    fontSize: 15,
                    lineHeight: 1.65,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {isThinking ? (
                    <span style={{ color: "#71717a" }}>● ● ●</span>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </main>

      {/* Floating Bottom Input */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "16px 20px 24px",
          background: "linear-gradient(to top, #09090b 70%, rgba(9,9,11,0))",
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            maxWidth: 680,
            margin: "0 auto",
            display: "flex",
            alignItems: "flex-end",
            gap: 8,
            background: "#18181b",
            border: "1px solid #27272a",
            borderRadius: 24,
            padding: "8px 10px 8px 18px",
            boxShadow: "0 8px 30px rgba(0, 0, 0, 0.5)",
          }}
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              resize: "none",
              fontSize: 15,
              lineHeight: 1.45,
              maxHeight: 140,
              padding: "6px 0",
              color: "#fafafa",
              fontFamily: "inherit",
              outline: "none",
            }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            style={{
              width: 34,
              height: 34,
              borderRadius: "999px",
              border: "none",
              background: loading || !input.trim() ? "#27272a" : "#fafafa",
              color: loading || !input.trim() ? "#71717a" : "#09090b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: loading || !input.trim() ? "not-allowed" : "pointer",
              fontSize: 16,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            ↑
          </button>
        </form>
      </div>
    </div>
  );
}