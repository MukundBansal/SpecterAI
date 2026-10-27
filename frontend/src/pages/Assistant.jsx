import { useState, useEffect, useRef } from "react";
import { chatApi } from "../api/client";
import "./Assistant.css";

const SUGGESTIONS = [
  "Analyze change of control",
  "SEBI compliance checklist",
  "Draft NDA review table",
  "Summarize Companies Act §166",
];

export default function Assistant() {
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [contextTab, setContextTab] = useState("outputs");
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  // Load threads on mount
  useEffect(() => {
    chatApi.listThreads().then(setThreads).catch(() => setThreads([]));
  }, []);

  // Load messages when thread changes
  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }
    chatApi.getThread(activeThread.id)
      .then((data) => setMessages(data.messages || []))
      .catch(() => setMessages([]));
  }, [activeThread]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const content = text || input.trim();
    if (!content || sending) return;
    setInput("");
    setSending(true);
    setError(null);

    try {
      let thread = activeThread;
      // Create new thread if none active
      if (!thread) {
        thread = await chatApi.createThread(content.slice(0, 60), "assistant");
        setActiveThread(thread);
        setThreads((prev) => [thread, ...prev]);
      }

      // Optimistically add user message
      const userMsg = {
        id: "temp-" + Date.now(),
        role: "user",
        content,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      // Send to backend and get response
      const response = await chatApi.sendMessage(thread.id, content);
      // Reload messages to get full server response
      const data = await chatApi.getThread(thread.id);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewThread = () => {
    setActiveThread(null);
    setMessages([]);
    setInput("");
  };

  return (
    <div className="assistant-layout">
      {/* ---- Main chat area ---- */}
      <div className="assistant-main">
        {/* Thread header */}
        <div className="thread-header">
          <div className="thread-header-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
            <span className="thread-title">
              {activeThread?.title || "New Conversation"}
            </span>
            {activeThread && (
              <span className="thread-subtitle" style={{ cursor: "pointer" }} onClick={startNewThread}>
                + New thread
              </span>
            )}
          </div>
          <div className="thread-header-right">
            <button className="btn btn-sm" onClick={startNewThread}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New
            </button>
          </div>
        </div>

        {/* Tool sidebar */}
        <div className="thread-tools">
          {[
            <svg key="1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
            <svg key="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>,
            <svg key="3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>,
            <svg key="4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" /></svg>,
            <svg key="5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
          ].map((icon, i) => (
            <button key={i} className="thread-tool-btn">{icon}</button>
          ))}
        </div>

        {/* Messages */}
        <div className="thread-messages">
          {messages.length === 0 && (
            <div style={{ color: "var(--text-muted)", fontSize: 14, textAlign: "center", marginTop: 40 }}>
              Start a conversation with SpecterAI
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`message message-${msg.role}`}>
              <p style={{ whiteSpace: "pre-wrap" }}>{msg.content}</p>
            </div>
          ))}
          {sending && (
            <div className="message message-assistant">
              <p style={{ color: "var(--text-muted)" }}>SpecterAI is thinking…</p>
            </div>
          )}
          {error && (
            <div className="message message-assistant" style={{ color: "#c0392b" }}>
              <p>Error: {error}</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion chips — only shown when no messages */}
        {messages.length === 0 && (
          <div className="suggestion-chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="suggestion-chip" onClick={() => sendMessage(s)}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" /></svg>
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input bar */}
        <div className="chat-input-bar">
          <button className="chat-input-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          </button>
          <input
            className="chat-input"
            placeholder="Ask SpecterAI anything..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <div className="chat-input-actions">
            <button className="chat-send-btn" disabled={!input.trim() || sending} onClick={() => sendMessage()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
            </button>
          </div>
        </div>
      </div>

      {/* ---- Right panel ---- */}
      <div className="assistant-panel">
        {/* Thread history */}
        <div className="panel-section">
          <div className="panel-section-header">
            <span className="panel-section-title">Threads</span>
            <span className="panel-progress-count">{threads.length} total</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {threads.length === 0 && (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>No threads yet</span>
            )}
            {threads.slice(0, 8).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveThread(t)}
                style={{
                  textAlign: "left",
                  background: activeThread?.id === t.id ? "rgba(0,0,0,0.06)" : "transparent",
                  border: "none",
                  borderRadius: 6,
                  padding: "6px 8px",
                  cursor: "pointer",
                  fontSize: 12,
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-body)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {t.title || "Untitled thread"}
              </button>
            ))}
          </div>
        </div>

        {/* Context */}
        <div className="panel-section">
          <div className="panel-section-header">
            <span className="panel-section-title">Context</span>
          </div>
          <div className="context-tabs">
            <button className={`context-tab ${contextTab === "outputs" ? "active" : ""}`} onClick={() => setContextTab("outputs")}>Outputs</button>
            <button className={`context-tab ${contextTab === "sources" ? "active" : ""}`} onClick={() => setContextTab("sources")}>Sources</button>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            {contextTab === "outputs" ? "No outputs yet" : "No sources cited"}
          </div>
        </div>

        {/* Properties */}
        <div className="panel-section">
          <div className="panel-section-header">
            <span className="panel-section-title">Properties</span>
          </div>
          <div className="property-rows">
            <div className="property-row">
              <span className="property-label">Agent</span>
              <span className="property-value"><span className="property-dot" style={{ background: "#3c2a1e" }} /> SpecterAI</span>
            </div>
            <div className="property-row">
              <span className="property-label">Knowledge</span>
              <span className="property-value">
                <span className="badge badge-green">Indian Statutes</span>
              </span>
            </div>
            <div className="property-row">
              <span className="property-label">Model</span>
              <span className="property-value"><span className="property-dot" style={{ background: "#d4a96a" }} /> Llama 3.3 70B</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
