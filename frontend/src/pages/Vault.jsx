import { useState } from "react";

const FILES = [
  { name: "Financials", category: null, type: "Folder", modified: "June 25, 2025", size: "412 MB" },
  { name: "Material Contracts", category: null, type: "Folder", modified: "June 25, 2025", size: "264 MB" },
  { name: "Shareholder Agreement_Executed.pdf", category: "Financial Statement", catColor: "#c0392b", type: "PDF", modified: "June 25, 2025", size: "0.02 KB" },
  { name: "Board Minutes_2023-2025.pdf", category: "Corporate Governance", catColor: "#d4a96a", type: "PDF", modified: "June 25, 2025", size: "192 KB" },
  { name: "Employment Agreement_CTO.pdf", category: "Employment", catColor: "#2980b9", type: "PDF", modified: "June 24, 2025", size: "84 KB" },
  { name: "NDA_Vendor_Template.docx", category: "Contracts", catColor: "#27ae60", type: "DOCX", modified: "June 23, 2025", size: "56 KB" },
  { name: "SEBI_Compliance_Report_Q2.pdf", category: "Regulatory", catColor: "#8e44ad", type: "PDF", modified: "June 20, 2025", size: "1.2 MB" },
];

export default function Vault() {
  const [query, setQuery] = useState("");

  return (
    <div className="page">
      {/* Header */}
      <div className="vault-header">
        <div className="vault-header-left">
          <button className="vault-back-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
          </button>
          <h1 className="page-title">Project Acme Virtual Data Room</h1>
          <span className="vault-file-count">345 files</span>
        </div>
        <div className="page-actions">
          <button className="btn btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
            Queries
          </button>
          <button className="btn btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></svg>
            Share
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="vault-tabs">
        <button className="vault-tab active">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" /></svg>
          Review table
        </button>
        <button className="vault-tab">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
          Draft document
        </button>
      </div>

      {/* Query input */}
      <div className="vault-query-card card">
        <div className="vault-query-labels">
          <span className="vault-query-label">Matters ▾</span>
          <span className="vault-query-label">Prompts ▾</span>
        </div>
        <div className="vault-query-selected">
          <span className="badge" style={{ background: "rgba(60,42,30,0.08)" }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: 4 }}><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
            Material Contracts
          </span>
        </div>
        <div className="vault-query-input-wrapper">
          <input
            className="vault-query-input"
            placeholder="Find any change-of-control provisions in material contracts that could require consent, notice, or termination rights."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="vault-query-actions">
          <button className="vault-query-action">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
            Files
          </button>
          <button className="vault-query-action">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            Sources
          </button>
          <button className="vault-query-action">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
            Improve
          </button>
          <div style={{ flex: 1 }} />
          <button className="chat-send-btn" style={{ width: 28, height: 28 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      {/* Quick action chips */}
      <div className="vault-chips">
        <button className="suggestion-chip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /></svg>
          Analyze change of control
        </button>
        <button className="suggestion-chip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /></svg>
          Loan portfolio review
        </button>
        <button className="suggestion-chip">··· View all</button>
      </div>

      {/* Files table */}
      <div className="vault-files-section">
        <div className="vault-files-header">
          <h2 style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, margin: 0 }}>Files</h2>
          <div className="vault-files-meta">
            <span className="vault-sync-badge">● Last synced 1 min ago ↗</span>
            <button className="btn btn-sm">⟳ Refresh</button>
            <div className="vault-search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              <input className="vault-search-input" placeholder="Search" />
            </div>
            <button className="btn btn-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /></svg>
              Filters
            </button>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Type</th>
              <th>Last modified</th>
              <th>Size</th>
            </tr>
          </thead>
          <tbody>
            {FILES.map((f) => (
              <tr key={f.name}>
                <td>
                  <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {f.type === "Folder" ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--text-muted)" stroke="none"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    )}
                    {f.name}
                  </span>
                </td>
                <td>{f.category ? <span className="badge" style={{ background: f.catColor + '12', color: f.catColor }}>{f.category}</span> : "—"}</td>
                <td>{f.type}</td>
                <td>{f.modified}</td>
                <td>{f.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
