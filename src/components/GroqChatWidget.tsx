"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../styles/Auth.module.css";

type ChatRole = "user" | "assistant";

interface ChatMessage {
  role: ChatRole;
  content: string;
}

const INITIAL_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "Hi there! I'm your JobFlow copilot. Ask anything about the dashboard, job workflows, or how to get the most out of the extension.",
};

export default function GroqChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    if (!isOpen) {
      setError(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...nextMessages] }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      const reply = data?.message?.content;

      if (typeof reply !== "string" || reply.trim().length === 0) {
        throw new Error("Empty response from assistant");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: reply.trim() }]);
    } catch (err: any) {
      console.error("Chat widget error:", err);
      setError("Something went wrong. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.chatWidgetShell} data-open={isOpen ? "true" : "false"}>
      <button
        type="button"
        className={styles.chatWidgetToggle}
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls="jobflow-chat-widget"
      >
        {isOpen ? "Close copilot" : "Ask JobFlow"}
      </button>

      {isOpen && (
        <div id="jobflow-chat-widget" className={styles.chatWidgetPanel}>
          <div className={styles.chatWidgetHeader}>
            <div>
              <span className={styles.chatWidgetBadge}>Groq powered</span>
              <h4 className={styles.chatWidgetTitle}>JobFlow Copilot</h4>
            </div>
          </div>

          <div ref={scrollRef} className={styles.chatWidgetTranscript}>
            {messages.map((message, idx) => (
              <div
                key={`${message.role}-${idx}`}
                className={
                  message.role === "assistant"
                    ? styles.chatWidgetBubbleAssistant
                    : styles.chatWidgetBubbleUser
                }
              >
                {message.content}
              </div>
            ))}
            {loading && (
              <div className={`${styles.chatWidgetBubbleAssistant} ${styles.chatWidgetBubbleTyping}`}>
                Thinking…
              </div>
            )}
          </div>

          <form className={styles.chatWidgetComposer} onSubmit={handleSubmit}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask how to optimise your applications or use the extension…"
              className={styles.chatWidgetInput}
              rows={2}
              disabled={loading}
            />
            <div className={styles.chatWidgetComposerActions}>
              {error && <span className={styles.chatWidgetError}>{error}</span>}
              <button type="submit" className={styles.chatWidgetSend} disabled={loading || !input.trim()}>
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
