import { useState } from "react";
import "./Assistant.css";

const SUGGESTIONS = [
  "Analyze change of control",
  "SEBI compliance checklist",
  "Draft NDA review table",
  "Summarize Companies Act §166",
];

const DEMO_MESSAGES = [
  {
    role: "user",
    text: "I just received the DRL from buyer's counsel. Help me work through the employment, litigation, material contracts, and regulatory sections — find the files, flag any issues, and start drafting the response docs.",
  },
  {
    role: "assistant",
    text: "I found the DRL and relevant matter documents in your Vault. Before I build the response plan, I have a few quick questions to make sure I scope it correctly.",
    steps: [
      { done: true, text: "Gather source documents from Acme Vault" },
      { done: true, text: "Identify risks across DRL items" },
      { done: false, text: "Draft per-item response memos using firm templates" },
      { done: false, text: "Assemble production sets and route flagged items for review" },
    ],
  },
  {
    role: "assistant",
    text: "Search complete. I've located responsive documents for all four DRL items — 6 executive employment agreements and the comp schedule for Item 7, the litigation hold memo and settlement agreement for Item 12, 11 material contracts 14 with COC clauses for Item 18, and CMA audit correspondence for Item 31. Proceeding to analysis.",
  },
  {
    role: "assistant",
    text: "I've created all the documents required. Everything's ready for you to review in the panel.",
  },
];

const CONTEXT_FILES = [
  { name: "Residential Lease Agreement.docx", color: "#c0392b" },
  { name: "Non-Disclosure Agreement.docx", color: "#2980b9" },
  { name: "Standard Lease Agreement.docx", color: "#27ae60" },
  { name: "Rental Deposit Agreement.docx", color: "#d4a96a" },
];

export default function Assistant() {
  const [input, setInput] = useState("");
  const [contextTab, setContextTab] = useState("outputs");

  return (
    <div className="assistant-layout">
      {/* ---- Main chat area ---- */}
      <div className="assistant-main">
        {/* Thread header */}
        <div className="thread-header">
          <div className="thread-header-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
            <span className="thread-title">Response to DRL</span>
            <span className="thread-subtitle">Set client matter</span>
          </div>
          <div className="thread-header-right">
            <button className="btn btn-sm">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></svg>
              Share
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
          {DEMO_MESSAGES.map((msg, i) => (
            <div key={i} className={`message message-${msg.role}`}>
              <p>{msg.text}</p>
            </div>
          ))}
        </div>

        {/* Suggestion chips */}
        <div className="suggestion-chips">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion-chip">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" /></svg>
              {s}
            </button>
          ))}
          <button className="suggestion-chip">··· View all</button>
        </div>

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
          />
          <div className="chat-input-actions">
            <button className="chat-input-icon" title="Files">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
            </button>
            <button className="chat-input-icon" title="Sources">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            </button>
            <button className="chat-send-btn" disabled={!input.trim()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
            </button>
          </div>
        </div>
      </div>

      {/* ---- Right panel ---- */}
      <div className="assistant-panel">
        {/* Progress */}
        <div className="panel-section">
          <div className="panel-section-header">
            <span className="panel-section-title">Progress</span>
            <span className="panel-progress-count">4 of 4 steps</span>
          </div>
          <div className="progress-steps">
            {DEMO_MESSAGES[1]?.steps?.map((step, i) => (
              <div key={i} className={`progress-step ${step.done ? "done" : ""}`}>
                <span className="progress-check">
                  {step.done ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                  ) : (
                    <span className="progress-circle" />
                  )}
                </span>
                <span className={step.done ? "progress-text-done" : ""}>{step.text}</span>
              </div>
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
          <div className="context-file-count">4 files</div>
          <div className="context-files">
            {CONTEXT_FILES.map((f) => (
              <div key={f.name} className="context-file">
                <span className="context-file-dot" style={{ background: f.color }} />
                {f.name}
              </div>
            ))}
          </div>
          <div className="context-actions">
            <button className="btn btn-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>
              Add to Vault
            </button>
            <button className="btn btn-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
              Download
            </button>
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
              <span className="property-value"><span className="property-dot" style={{ background: "#d4a96a" }} /> GPT-4</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
