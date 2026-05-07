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
    "Hi there! I'm the JobPilot assistant. Ask about your dashboard, workflows, or anything else you need.",
};

const QUICK_PROMPTS = [
  "What's trending in my applications?",
  "How do I generate a tailored resume?",
  "Remind me how to import roles from the extension.",
];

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

  const submitPrompt = async (payload: ChatMessage[]) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      const reply = data?.message?.content;

      if (typeof reply !== "string" || reply.trim().length === 0) {
        throw new Error("Empty response from assistant");
      }

      setMessages([...payload, { role: "assistant", content: reply.trim() }]);
    } catch (err: any) {
      console.error("Chat widget error:", err);
      setError("Something went wrong. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    if (loading) return;
    const trimmed = prompt.trim();
    if (!trimmed) return;
    const payload: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setInput("");
    setMessages(payload);
    submitPrompt(payload);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const payload: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(payload);
    setInput("");
    submitPrompt(payload);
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
        {isOpen ? "Close chat" : "Chat with JobPilot"}
      </button>

      {isOpen && (
        <div id="jobflow-chat-widget" className={styles.chatWidgetPanel}>
          <div className={styles.chatWidgetHeader}>
            <div>
              <span className={styles.chatWidgetBadge}>Groq powered</span>
              <h4 className={styles.chatWidgetTitle}>JobPilot Assistant</h4>
              <p className={styles.chatWidgetSubtitle}>Ask about features, workflows, or anything else.</p>
            </div>
          </div>

          <div className={styles.chatWidgetPrompts}>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className={styles.chatWidgetPrompt}
                onClick={() => handleQuickPrompt(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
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
              placeholder="Ask a questions about jobpilot..."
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
