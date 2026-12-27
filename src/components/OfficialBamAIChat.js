"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MessageCircle, X, Send, LoaderCircle } from "lucide-react";
import { sendAiAssistantMessage } from "@/lib/api";

const welcome = {
  role: "assistant",
  content: "Welcome to OfficialBamClothings. I’m your personal style assistant. I can help you discover pieces, check available options and put together a look. What are you looking for today?"
};

const suggestions = [
  "Show me men's styles",
  "Help me build an outfit",
  "What accessories do you have?",
  "How does delivery work?"
];

export default function OfficialBamAIChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      inputRef.current?.focus();
    }
  }, [open, messages, sending]);

  if (pathname?.startsWith("/admin")) return null;

  async function sendMessage(value) {
    const text = String(value || "").trim();
    if (!text || sending || text.length > 1200) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setSending(true);

    try {
      const history = nextMessages.slice(-10).map(({ role, content }) => ({ role, content }));
      const reply = await sendAiAssistantMessage(history);
      setMessages((current) => [...current, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "The assistant is unavailable right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(draft);
  }

  return (
    <div className="obc-ai-root">
      {open && (
        <section className="obc-ai-panel" aria-label="OfficialBam AI Assistant">
          <header className="obc-ai-header">
            <div className="obc-ai-avatar"><Image src="/IMG_20261227_144804_269.png" alt="OfficialBamClothings" width={80} height={80} unoptimized /></div>
            <div className="obc-ai-heading">
              <strong>OfficialBam AI</strong>
              <span>Your personal style assistant</span>
            </div>
            <button type="button" className="obc-ai-close" onClick={() => setOpen(false)} aria-label="Close chat">
              <X size={20} />
            </button>
          </header>

          <div className="obc-ai-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={"obc-ai-message " + (message.role === "user" ? "user" : "assistant")} key={index}>
                {message.content}
              </div>
            ))}
            {sending && (
              <div className="obc-ai-message assistant obc-ai-thinking">
                <LoaderCircle size={15} className="obc-ai-spin" /> Finding the right answer…
              </div>
            )}
            {error && <p className="obc-ai-error" role="alert">{error}</p>}
            {messages.length === 1 && !sending && (
              <div className="obc-ai-suggestions">
                <span>TRY ASKING</span>
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => sendMessage(suggestion)}>{suggestion}</button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="obc-ai-composer" onSubmit={handleSubmit}>
            <label className="obc-ai-sr-only" htmlFor="obc-ai-input">Message OfficialBam AI</label>
            <textarea
              id="obc-ai-input"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit(event);
                }
              }}
              placeholder="Ask about styles, sizes or delivery…"
              rows={1}
              maxLength={1200}
              disabled={sending}
            />
            <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message">
              {sending ? <LoaderCircle size={17} className="obc-ai-spin" /> : <Send size={17} />}
            </button>
          </form>
          <p className="obc-ai-disclaimer">For order details, please sign in to your account. AI responses may need confirmation.</p>
        </section>
      )}

      <button
        type="button"
        className={"obc-ai-launcher" + (open ? " is-open" : "")}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close OfficialBam AI Assistant" : "Chat with OfficialBam AI Assistant"}
        aria-expanded={open}
      >
        {open ? <X size={23} /> : <><Image src="/IMG_20261227_144804_269.png" alt="" width={30} height={30} unoptimized /><span>OFFICIALBAM AI</span></>}
      </button>
    </div>
  );
}
