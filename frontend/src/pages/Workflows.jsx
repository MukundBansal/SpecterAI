import { useState, useEffect } from "react";
import { workflowsApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";
import { useSpeechToText } from "../hooks/useSpeechToText";
import SpeechMicButton from "../components/SpeechMicButton";
import "./Workflows.css";

// Built-in workflow templates with rich defaults for Indian legal practice
const TEMPLATES = [
  {
    title: "Contract Review",
    desc: "Analyze contracts clause-by-clause against your playbook. Flags risks, missing terms, and non-standard language under Indian law.",
    category: "contracts",
    badge: "Contracts",
    steps: ["Review Focus", "AI Risk Scan", "Executive Report"],
    options: [
      "M&A Due Diligence & Change of Control",
      "Vendor Risk & Indemnity Assessment",
      "Employment & IP Assignment Audit",
      "General Regulatory & Enforceability Review",
    ],
    defaultContext:
      "Agreement between Alpha Tech Services Pvt Ltd ('Vendor') and Zeta Retail India Ltd ('Customer').\n\n" +
      "Section 8 (Limitation of Liability): 'Vendor maximum aggregate liability shall under no circumstances exceed the total fees paid in the preceding 1 month.'\n\n" +
      "Section 12 (Termination): 'Vendor may terminate for convenience upon 7 days written notice. Customer shall have no right of termination for convenience.'\n\n" +
      "Section 15 (Governing Law): 'Governing Law: England and Wales. Dispute Resolution: LCIA London.'",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    title: "Due Diligence Checklist",
    desc: "Systematically review all data room documents against a configurable due diligence matrix under Companies Act 2013.",
    category: "due_diligence",
    badge: "M&A Diligence",
    steps: ["Entity Scope", "Statutory Diligence", "Findings Report"],
    options: [
      "Private Limited Company (Startup / Growth Stage)",
      "Listed Public Company (SEBI LODR Compliance)",
      "DPIIT-Recognized Startup (Angel Tax & Exemptions)",
      "Limited Liability Partnership (LLP Act 2008)",
    ],
    defaultContext:
      "Target: NeoScale Logistics Pvt Ltd (Incorporated Jan 2021, Bangalore).\n\n" +
      "Authorized Capital: Rs. 50,00,000; Paid-up: Rs. 10,00,000.\n" +
      "1. Form PAS-3 for Series A equity allotment filed with 45 days delay at RoC Bangalore.\n" +
      "2. 2 independent software contractors engaged without signed intellectual property assignment agreements.\n" +
      "3. Lease deed for primary fulfillment center unregistered under the Registration Act, 1908.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    title: "Compliance Audit",
    desc: "Scan organizational documents against SEBI, RBI, MCA, and DPDP Act 2023 regulatory requirements.",
    category: "compliance",
    badge: "Regulatory",
    steps: ["Regulatory Framework", "Gap Analyzer", "Compliance Scorecard"],
    options: [
      "MCA — Companies Act 2013 & Secretarial Standards",
      "SEBI — LODR & Insider Trading (PIT) Regulations",
      "RBI — Digital Lending Guidelines & NBFC Norms",
      "DPDP Act 2023 — Data Protection & Privacy Governance",
    ],
    defaultContext:
      "Company: FinBridge Technologies India Pvt Ltd (Digital lending service provider partnered with a licensed NBFC).\n\n" +
      "Scope of Audit:\n" +
      "1. Adherence to RBI Digital Lending Guidelines 2022 regarding borrower consent and data localization.\n" +
      "2. Maintenance of First Loss Default Guarantee (FLDG) within 5% portfolio limits.\n" +
      "3. Annual Secretarial return MGT-7 and AOC-4 filing timeline status under Companies Act 2013.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    title: "Legal Research",
    desc: "Multi-step research across Indian statute corpus and judicial precedents with cited doctrines.",
    category: "research",
    badge: "Research",
    steps: ["Legal Domain", "Precedent Synthesis", "Research Memo"],
    options: [
      "Corporate Law & Shareholder Disputes (Companies Act / NCLT)",
      "Commercial Contracts, Injunctions & Damages (Contract Act 1872)",
      "Domestic & International Commercial Arbitration (A&C Act 1996)",
      "Digital Economy & Data Privacy (DPDP Act 2023 / IT Act 2000)",
    ],
    defaultContext:
      "What is the current legal enforceability of post-termination non-solicitation clauses for employees and customers under Section 27 of the Indian Contract Act, 1872? Can an Indian court grant an interim injunction under the Specific Relief Act, 1963?",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    title: "Draft Generation",
    desc: "Generate professional, ready-to-execute legal documents tailored to Indian jurisdiction and dispute resolution.",
    category: "drafting",
    badge: "Drafting",
    steps: ["Agreement Type", "Drafting Engine", "Executable Draft"],
    options: [
      "Mutual Non-Disclosure Agreement (NDA)",
      "Consultancy & Professional Services Agreement",
      "Board Resolution (Section 179 Companies Act 2013)",
      "Director Independence Declaration (Section 149(6))",
    ],
    defaultContext:
      "Parties: Specter Technologies India Pvt Ltd ('Disclosing Party') and Meridian Capital Advisors LLP ('Receiving Party').\n\n" +
      "Commercial Purpose: Evaluation of proprietary AI legal technology integration.\n" +
      "Term: 2 years from Effective Date.\n" +
      "Governing Law: Laws of India. Seat of Arbitration: New Delhi under Arbitration and Conciliation Act, 1996.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
  },
  {
    title: "Clause Comparison",
    desc: "Compare contract clauses side-by-side, analyzing leverage, legal exposure, and compromise fallbacks.",
    category: "contracts",
    badge: "Comparison",
    steps: ["Clause Category", "Variance Analysis", "Comparison Matrix"],
    options: [
      "Limitation of Liability & Indemnity Caps",
      "Non-Compete, Non-Solicit & Exclusivity (Section 27)",
      "Termination for Convenience & Material Breach Remedies",
      "Intellectual Property Ownership & Moral Rights Waiver",
    ],
    defaultContext:
      "Clause Version A (Customer Draft):\n'The Vendor shall unconditionally defend, indemnify, and hold harmless the Customer against any and all claims, losses, damages, liabilities, and expenses arising out of any breach, negligence, or willful misconduct without any monetary cap.'\n\n" +
      "vs\n\n" +
      "Clause Version B (Vendor Redline):\n'Vendor liability under this indemnity shall be strictly limited to direct damages and shall not exceed the fees paid in the last 12 months, excluding all indirect, consequential, or punitive damages.'",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

// Renders inline formatted elements (**bold**, *italic*, `code`, and risk badges)
function renderWorkflowInline(text) {
  if (!text) return null;
  let t = text.replace(/(?:\*[\s\t]*\+|\+[\s\t]*\*|\+[\s\t]*\+)/g, "**");
  t = t.replace(/:\*(?!\*)/g, ":");

  const cleanText = t.replace(/^\*{1,2}([^*]+)\*{1,2}$/, "$1").trim().toUpperCase();
  if (cleanText === "CRITICAL" || cleanText === "RED FLAG") {
    return <span className="workflow-risk-badge badge-critical">{cleanText}</span>;
  }
  if (cleanText === "HIGH") {
    return <span className="workflow-risk-badge badge-high">{cleanText}</span>;
  }
  if (cleanText === "MEDIUM" || cleanText === "YELLOW FLAG") {
    return <span className="workflow-risk-badge badge-medium">{cleanText}</span>;
  }
  if (cleanText === "LOW" || cleanText === "GREEN FLAG") {
    return <span className="workflow-risk-badge badge-low">{cleanText}</span>;
  }

  const tokens = [];
  const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(t)) !== null) {
    if (match.index > lastIndex) {
      const plain = t.slice(lastIndex, match.index).replace(/\*/g, "");
      if (plain) tokens.push(plain);
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      const inner = token.slice(2, -2).replace(/^\*+|\*+$/g, "");
      const innerUpper = inner.trim().toUpperCase();
      if (innerUpper === "CRITICAL" || innerUpper === "RED FLAG") {
        tokens.push(<span key={key++} className="workflow-risk-badge badge-critical">{innerUpper}</span>);
      } else if (innerUpper === "HIGH") {
        tokens.push(<span key={key++} className="workflow-risk-badge badge-high">{innerUpper}</span>);
      } else if (innerUpper === "MEDIUM" || innerUpper === "YELLOW FLAG") {
        tokens.push(<span key={key++} className="workflow-risk-badge badge-medium">{innerUpper}</span>);
      } else if (innerUpper === "LOW" || innerUpper === "GREEN FLAG") {
        tokens.push(<span key={key++} className="workflow-risk-badge badge-low">{innerUpper}</span>);
      } else {
        tokens.push(<strong key={key++} className="legal-bold">{inner}</strong>);
      }
    } else if (token.startsWith("*") && token.endsWith("*") && token.length >= 2) {
      const inner = token.slice(1, -1).replace(/^\*+|\*+$/g, "");
      tokens.push(<strong key={key++} className="legal-bold">{inner}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      tokens.push(<code key={key++} className="legal-code">{token.slice(1, -1)}</code>);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < t.length) {
    const plain = t.slice(lastIndex).replace(/\*/g, "");
    if (plain) tokens.push(plain);
  }
  return tokens;
}

function WorkflowReportView({ content }) {
  if (!content) return <p style={{ color: "var(--text-muted)", margin: 0 }}>No output generated.</p>;

  const cleaned = content
    .replace(/(?:\*[\s\t]*\+|\+[\s\t]*\*|\+[\s\t]*\+)/g, "**")
    .replace(/^([ \t]*)#{1,6}[ \t]+/gm, "$1### ")
    .replace(/:\*(?!\*)/g, ":");

  const lines = cleaned.split("\n");
  const blocks = [];
  let currentTable = null;
  let currentList = null;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed || !/[A-Za-z0-9]/.test(trimmed)) {
      if (currentTable) { blocks.push(currentTable); currentTable = null; }
      if (currentList) { blocks.push(currentList); currentList = null; }
      continue;
    }

    // Horizontal divider
    if (/^[-*_]{3,}$/.test(trimmed)) {
      if (currentTable) { blocks.push(currentTable); currentTable = null; }
      if (currentList) { blocks.push(currentList); currentList = null; }
      blocks.push({ type: "divider" });
      continue;
    }

    // Markdown table row
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      if (currentList) { blocks.push(currentList); currentList = null; }
      if (/^\|[\s\-:|]+\|$/.test(trimmed)) {
        continue;
      }
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim().replace(/:\*(?!\*)/g, ":"));

      if (!currentTable) {
        currentTable = { type: "table", headers: cells, rows: [] };
      } else {
        currentTable.rows.push(cells);
      }
      continue;
    } else {
      if (currentTable) {
        blocks.push(currentTable);
        currentTable = null;
      }
    }

    // Headings (### Title or **Title:**)
    const hashHeading = trimmed.match(/^#{1,6}\s*(.*)/);
    const numBoldHeading = trimmed.match(/^([0-9]+\.)\s*\*{1,2}([^*]+)\*{1,2}:?$/);
    const boldHeading = trimmed.match(/^\*{1,2}([^*]+)\*{1,2}:?$/);

    if (hashHeading || numBoldHeading || boldHeading) {
      if (currentList) { blocks.push(currentList); currentList = null; }
      let hText = "";
      if (hashHeading) hText = hashHeading[1].replace(/\*/g, "").trim();
      else if (numBoldHeading) hText = `${numBoldHeading[1]} ${numBoldHeading[2]}`.replace(/\*/g, "").trim();
      else if (boldHeading) hText = boldHeading[1].replace(/\*/g, "").trim();
      blocks.push({ type: "heading", text: hText });
      continue;
    }

    // Numbered step
    const numMatch = trimmed.match(/^([0-9]+)\.[ \t]+(.*)/);
    if (numMatch) {
      const numText = numMatch[2].trim();
      if (numText && /[A-Za-z0-9]/.test(numText)) {
        if (!currentList || currentList.type !== "number") {
          if (currentList) blocks.push(currentList);
          currentList = { type: "number", items: [] };
        }
        currentList.items.push({ num: numMatch[1], text: numText });
      }
      continue;
    }

    // Bullet item
    const bulletMatch = trimmed.match(/^[•\*\-\+][ \t]+(.*)/);
    if (bulletMatch) {
      const itemText = bulletMatch[1].trim();
      if (itemText && /[A-Za-z0-9]/.test(itemText)) {
        if (!currentList || currentList.type !== "bullet") {
          if (currentList) blocks.push(currentList);
          currentList = { type: "bullet", items: [] };
        }
        currentList.items.push(itemText);
      }
      continue;
    }

    // Regular paragraph
    if (currentList) { blocks.push(currentList); currentList = null; }
    blocks.push({ type: "paragraph", text: trimmed });
  }

  if (currentTable) blocks.push(currentTable);
  if (currentList) blocks.push(currentList);

  return (
    <div className="workflow-report-view">
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h4 key={idx} className="workflow-section-heading">
              {renderWorkflowInline(block.text)}
            </h4>
          );
        }
        if (block.type === "divider") {
          return <hr key={idx} className="workflow-divider" />;
        }
        if (block.type === "table") {
          return (
            <div key={idx} className="workflow-table-wrap">
              <table className="workflow-table">
                <thead>
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx}>{renderWorkflowInline(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{renderWorkflowInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "number") {
          return (
            <ol key={idx} className="workflow-steps">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="workflow-step-item">
                  <span className="workflow-step-num">{item.num}</span>
                  <span style={{ flex: 1 }}>{renderWorkflowInline(item.text)}</span>
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === "bullet") {
          return (
            <ul key={idx} className="workflow-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="workflow-list-item">
                  <span className="workflow-bullet-dot" />
                  <span style={{ flex: 1 }}>{renderWorkflowInline(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "paragraph") {
          return (
            <p key={idx} className="workflow-p">
              {renderWorkflowInline(block.text)}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}

export default function Workflows() {
  const { lang, dict } = useLanguage();
  const [workflows, setWorkflows] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("templates"); // "templates" | "mine" | "history"
  const [creating, setCreating] = useState(null);
  const [error, setError] = useState(null);

  // Runner Modal State
  const [activeWorkflow, setActiveWorkflow] = useState(null);
  const [runnerFocus, setRunnerFocus] = useState("");
  const [runnerContext, setRunnerContext] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [activeRunResult, setActiveRunResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const {
    isListening,
    isTranscribing,
    interimText,
    speechError,
    clearSpeechError,
    toggleListening,
    stopListening,
  } = useSpeechToText((spoken) => {
    setRunnerContext((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  });

  const load = async () => {
    setLoading(true);
    try {
      const [w, r] = await Promise.all([workflowsApi.list(), workflowsApi.listRuns()]);
      setWorkflows(w || []);
      setRuns(r || []);
    } catch (err) {
      console.error("Failed to load workflows:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addWorkflowFromTemplate = async (t) => {
    setCreating(t.title);
    setError(null);
    try {
      await workflowsApi.create(t.title, t.category, t.desc);
      await load();
      setTab("mine");
    } catch (err) {
      setError(err.message || "Failed to create workflow");
    } finally {
      setCreating(null);
    }
  };

  const openRunner = (workflow, template = null) => {
    const tmpl =
      template ||
      TEMPLATES.find((t) => t.title.toLowerCase() === (workflow.name || "").toLowerCase()) ||
      TEMPLATES[0];

    setActiveWorkflow(workflow);
    setRunnerFocus(tmpl.options[0]);
    setRunnerContext(tmpl.defaultContext);
    setActiveRunResult(null);
  };

  const quickRunTemplate = async (t) => {
    setError(null);
    try {
      // Find existing workflow or create one
      let wf = workflows.find((w) => w.name.toLowerCase() === t.title.toLowerCase());
      if (!wf) {
        wf = await workflowsApi.create(t.title, t.category, t.desc);
        await load();
      }
      openRunner(wf, t);
    } catch (err) {
      setError(err.message || "Failed to initialize workflow");
    }
  };

  const executeRun = async () => {
    if (!activeWorkflow || isRunning) return;
    if (isListening) stopListening();
    clearSpeechError();
    setIsRunning(true);
    setError(null);

    try {
      const run = await workflowsApi.startRun(activeWorkflow.id, {
        focus: runnerFocus,
        matter_input: runnerContext,
        language: lang,
      });
      setActiveRunResult(run);
      await load();
    } catch (err) {
      setError(err.message || "Workflow execution failed");
    } finally {
      setIsRunning(false);
    }
  };

  const deleteWorkflow = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(dict.workflows.confirmDelete)) return;
    try {
      await workflowsApi.delete(id);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
      setRuns((prev) => prev.filter((r) => r.workflow_id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete workflow");
    }
  };

  const viewHistoricalRun = (run) => {
    const wf = workflows.find((w) => w.id === run.workflow_id) || {
      name: run.collected_values?.workflow_name || "Workflow",
      id: run.workflow_id,
    };
    setActiveWorkflow(wf);
    setActiveRunResult(run);
    const tmpl = TEMPLATES.find((t) => t.title.toLowerCase() === (wf.name || "").toLowerCase()) || TEMPLATES[0];
    setRunnerFocus(run.collected_values?.inputs?.focus || tmpl.options[0]);
    setRunnerContext(run.collected_values?.inputs?.matter_input || tmpl.defaultContext);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const runCountFor = (workflowId) => runs.filter((r) => r.workflow_id === workflowId).length;

  return (
    <div className="page">
      {/* Header */}
      <div className="workflows-header-wrap">
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{dict.workflows.title}</h1>
          <div className="workflows-title-sub">
            {dict.workflows.subtitle}
          </div>
        </div>

        <div className="workflows-tabs">
          <button
            className={`workflows-tab-btn ${tab === "templates" ? "active" : ""}`}
            onClick={() => setTab("templates")}
          >
            {dict.workflows.tabTemplates} ({TEMPLATES.length})
          </button>
          <button
            className={`workflows-tab-btn ${tab === "mine" ? "active" : ""}`}
            onClick={() => setTab("mine")}
          >
            {dict.workflows.tabMine} ({workflows.length})
          </button>
          <button
            className={`workflows-tab-btn ${tab === "history" ? "active" : ""}`}
            onClick={() => setTab("history")}
          >
            {dict.workflows.tabHistory} ({runs.length})
          </button>
        </div>
      </div>

      {error && (
        <div style={{ color: "#c0392b", fontSize: 13, marginBottom: 16, padding: "10px 14px", background: "rgba(192,57,43,0.08)", borderRadius: 8, border: "1px solid rgba(192,57,43,0.2)" }}>
          {error}
        </div>
      )}

      {/* ─── TAB 1: TEMPLATES ─── */}
      {tab === "templates" && (
        <div className="grid-3">
          {TEMPLATES.map((w) => (
            <div key={w.title} className="card workflow-card" style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div className="workflow-icon">{w.icon}</div>
                <span className="workflow-cat-badge">{w.badge}</span>
              </div>

              <h3 className="workflow-title" style={{ marginTop: 6 }}>{w.title}</h3>
              <p className="workflow-desc">{w.desc}</p>

              {/* Pipeline Ribbon */}
              <div className="workflow-pipeline-ribbon">
                {w.steps.map((st, idx) => (
                  <span key={st} className="workflow-pipeline-node">
                    <span className="workflow-pipeline-num">{idx + 1}</span>
                    <span>{st}</span>
                    {idx < w.steps.length - 1 && <span className="workflow-pipeline-arrow">→</span>}
                  </span>
                ))}
              </div>

              <div className="workflow-footer" style={{ marginTop: "auto" }}>
                <button
                  className="btn btn-sm"
                  onClick={() => quickRunTemplate(w)}
                >
                  {dict.workflows.quickRun}
                </button>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => addWorkflowFromTemplate(w)}
                  disabled={creating === w.title}
                >
                  {creating === w.title ? dict.workflows.adding : dict.workflows.useTemplate}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── TAB 2: MY WORKFLOWS ─── */}
      {tab === "mine" && (
        loading ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "32px 0", textAlign: "center" }}>
            {dict.workflows.loading}
          </div>
        ) : workflows.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
            <h3 style={{ margin: "0 0 8px" }}>{dict.workflows.emptyMineTitle}</h3>
            <p style={{ color: "var(--text-dim)", fontSize: 13, marginBottom: 20 }}>
              {dict.workflows.emptyMineDesc}
            </p>
            <button className="btn btn-primary" onClick={() => setTab("templates")}>
              {dict.workflows.browseTemplates}
            </button>
          </div>
        ) : (
          <div className="grid-3">
            {workflows.map((w) => {
              const tmpl = TEMPLATES.find((t) => t.title.toLowerCase() === (w.name || "").toLowerCase()) || TEMPLATES[0];
              const runCount = runCountFor(w.id);

              return (
                <div key={w.id} className="card workflow-card" style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div className="workflow-icon">{tmpl.icon}</div>
                    <span className="badge" style={{ background: "rgba(39, 174, 96, 0.1)", color: "#27ae60", fontSize: 11 }}>
                      {dict.workflows.activePipeline}
                    </span>
                  </div>

                  <h3 className="workflow-title" style={{ marginTop: 6 }}>{w.name}</h3>
                  <p className="workflow-desc">{w.description || "Autonomous multi-step execution pipeline"}</p>

                  <div className="workflow-pipeline-ribbon">
                    {tmpl.steps.map((st, idx) => (
                      <span key={st} className="workflow-pipeline-node">
                        <span className="workflow-pipeline-num">{idx + 1}</span>
                        <span>{st}</span>
                        {idx < tmpl.steps.length - 1 && <span className="workflow-pipeline-arrow">→</span>}
                      </span>
                    ))}
                  </div>

                  <div className="workflow-footer" style={{ marginTop: "auto" }}>
                    <span className="workflow-runs">{runCount} {runCount === 1 ? dict.workflows.runSingular : dict.workflows.runs}</span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-sm"
                        style={{ color: "var(--red)" }}
                        onClick={(e) => deleteWorkflow(w.id, e)}
                      >
                        {dict.vault.deleteBtn}
                      </button>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => openRunner(w, tmpl)}
                      >
                        {dict.workflows.runBtn}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ─── TAB 3: RUN HISTORY ─── */}
      {tab === "history" && (
        runs.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
            <h3 style={{ margin: "0 0 8px" }}>{dict.workflows.emptyHistoryTitle}</h3>
            <p style={{ color: "var(--text-dim)", fontSize: 13, marginBottom: 20 }}>
              {dict.workflows.emptyHistoryDesc}
            </p>
            <button className="btn btn-primary" onClick={() => setTab("templates")}>
              {dict.workflows.selectWorkflow}
            </button>
          </div>
        ) : (
          <div className="card workflow-history-card">
            {runs.map((r) => {
              const dateStr = new Date(r.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              });
              const output = r.collected_values?.final_output || "";
              const focus = r.collected_values?.inputs?.focus || "Standard";
              const wfName = r.collected_values?.workflow_name || "Workflow Execution";

              return (
                <div key={r.id} className="workflow-history-row">
                  <div style={{ flex: 1, paddingRight: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: 14 }}>{wfName}</strong>
                      <span className="badge badge-green" style={{ fontSize: 10 }}>{dict.workflows.completed}</span>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{dateStr}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 4 }}>
                      {dict.workflows.parameter} <em>{focus}</em>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 640 }}>
                      {output.slice(0, 150)}…
                    </div>
                  </div>

                  <button className="btn btn-sm btn-primary" onClick={() => viewHistoricalRun(r)}>
                    {dict.workflows.viewOutput}
                  </button>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ─── INTERACTIVE WORKFLOW RUNNER MODAL ─── */}
      {activeWorkflow && (
        <div className="workflow-modal-overlay" onClick={() => !isRunning && setActiveWorkflow(null)}>
          <div className="workflow-modal-box" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="workflow-modal-header">
              <div>
                <h2 className="workflow-modal-title">{activeWorkflow.name}</h2>
                <div className="workflow-modal-subtitle">
                  {dict.workflows.modalSubtitle}
                </div>
              </div>
              <button
                className="btn btn-sm"
                onClick={() => !isRunning && setActiveWorkflow(null)}
                disabled={isRunning}
              >
                ✕ {dict.workflows.close}
              </button>
            </div>

            {/* Modal Body */}
            <div className="workflow-modal-body">
              {/* Step Tracker */}
              {(() => {
                const tmpl =
                  TEMPLATES.find((t) => t.title.toLowerCase() === (activeWorkflow.name || "").toLowerCase()) ||
                  TEMPLATES[0];

                return (
                  <div className="workflow-step-tracker">
                    <div className={`workflow-step-pill ${activeRunResult ? "completed" : "completed"}`}>
                      <div className="workflow-step-indicator">✓</div>
                      <span>1. {tmpl.steps[0]}</span>
                    </div>
                    <div className={`workflow-step-pill ${isRunning ? "running" : activeRunResult ? "completed" : ""}`}>
                      <div className="workflow-step-indicator">{activeRunResult ? "✓" : "2"}</div>
                      <span>2. {tmpl.steps[1]}</span>
                    </div>
                    <div className={`workflow-step-pill ${activeRunResult ? "completed" : ""}`}>
                      <div className="workflow-step-indicator">{activeRunResult ? "✓" : "3"}</div>
                      <span>3. {tmpl.steps[2]}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Configuration Area */}
              {!activeRunResult && (
                <>
                  <div>
                    <label className="workflow-input-label">{dict.workflows.focusArea}</label>
                    <div className="workflow-input-desc">
                      {dict.workflows.focusDesc}
                    </div>
                    <select
                      className="workflow-select"
                      value={runnerFocus}
                      onChange={(e) => setRunnerFocus(e.target.value)}
                      disabled={isRunning}
                    >
                      {(
                        TEMPLATES.find(
                          (t) => t.title.toLowerCase() === (activeWorkflow.name || "").toLowerCase()
                        )?.options || [runnerFocus]
                      ).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <label className="workflow-input-label" style={{ marginBottom: 0 }}>{dict.workflows.matterContext}</label>
                      <SpeechMicButton
                        size="sm"
                        isListening={isListening}
                        isTranscribing={isTranscribing}
                        onClick={toggleListening}
                        disabled={isRunning}
                      />
                    </div>
                    <div className="workflow-input-desc">
                      {dict.workflows.matterDesc}
                    </div>
                    {(isListening || isTranscribing || speechError) && (
                      <div
                        style={{
                          marginBottom: 8,
                          padding: "5px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          background: speechError ? "rgba(192, 57, 43, 0.08)" : "rgba(60, 42, 30, 0.06)",
                          color: speechError ? "#c0392b" : "var(--accent)",
                        }}
                      >
                        {speechError
                          ? speechError
                          : isTranscribing
                          ? dict.speech.transcribing
                          : interimText || dict.speech.listening}
                      </div>
                    )}
                    <textarea
                      className="workflow-textarea"
                      value={runnerContext}
                      onChange={(e) => setRunnerContext(e.target.value)}
                      disabled={isRunning}
                      placeholder={dict.workflows.matterPh}
                    />
                  </div>
                </>
              )}

              {/* Running indicator */}
              {isRunning && (
                <div style={{ textAlign: "center", padding: "30px 10px", background: "rgba(60,42,30,0.03)", borderRadius: 10 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "var(--accent)", marginBottom: 8 }}>
                    {dict.workflows.executingTitle}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-dim)" }}>
                    {dict.workflows.executingDesc}
                  </div>
                </div>
              )}

              {/* Output Display */}
              {activeRunResult && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                    <div>
                      <span className="badge badge-green" style={{ marginRight: 8 }}>{dict.workflows.execComplete}</span>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {new Date(activeRunResult.created_at).toLocaleTimeString()}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => copyToClipboard(activeRunResult.collected_values?.final_output || "")}
                      >
                        {copied ? dict.workflows.copied : dict.workflows.copyOutput}
                      </button>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => setActiveRunResult(null)}
                      >
                        {dict.workflows.runAgain}
                      </button>
                    </div>
                  </div>

                  <div className="workflow-output-box">
                    <WorkflowReportView content={activeRunResult.collected_values?.final_output || ""} />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="workflow-modal-footer">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {dict.workflows.modelLabel} <strong>openai/gpt-oss-120b</strong> {dict.workflows.viaGroq}
              </span>

              {!activeRunResult && (
                <button
                  className="btn btn-primary"
                  onClick={executeRun}
                  disabled={isRunning}
                  style={{ minWidth: 160 }}
                >
                  {isRunning ? dict.workflows.executingBtn : dict.workflows.runWorkflowAgent}
                </button>
              )}

              {activeRunResult && (
                <button className="btn" onClick={() => setActiveWorkflow(null)}>
                  {dict.workflows.close}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
