import { useState, useEffect } from "react";
import { chatApi, vaultApi, workflowsApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";
import { useSpeechToText } from "../hooks/useSpeechToText";
import SpeechMicButton from "../components/SpeechMicButton";
import "./Workflows.css";

const CATEGORY_KEYS = [
  "contracts",
  "due_diligence",
  "compliance",
  "research",
  "drafting",
  "general",
];

function getWorkflowIcon(category, name = "") {
  const lower = name.toLowerCase();
  if (lower.includes("comparison") || lower.includes("variance")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    );
  }
  switch (category) {
    case "due_diligence":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case "compliance":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "research":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case "drafting":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      );
    case "contracts":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
  }
}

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

function WorkflowReportView({ content, noOutputText = "No output generated." }) {
  if (!content) return <p style={{ color: "var(--text-muted)", margin: 0 }}>{noOutputText}</p>;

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

    if (!trimmed || !/[\p{L}\p{N}]/u.test(trimmed)) {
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
      if (numText && /[\p{L}\p{N}]/u.test(numText)) {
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
      if (itemText && /[\p{L}\p{N}]/u.test(itemText)) {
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
  const [templates, setTemplates] = useState([]);
  const [activeModel, setActiveModel] = useState("");
  const [workflows, setWorkflows] = useState([]);
  const [runs, setRuns] = useState([]);
  const [vaultDocs, setVaultDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("templates"); // "templates" | "mine" | "history"
  const [creating, setCreating] = useState(null);
  const [error, setError] = useState(null);

  // Custom Workflow Builder Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("contracts");
  const [customDesc, setCustomDesc] = useState("");
  const [customFocusText, setCustomFocusText] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [creatingCustom, setCreatingCustom] = useState(false);

  // Runner Modal State
  const [activeWorkflow, setActiveWorkflow] = useState(null);
  const [runnerSteps, setRunnerSteps] = useState([]);
  const [runnerOptions, setRunnerOptions] = useState([]);
  const [runnerFocus, setRunnerFocus] = useState("");
  const [customFocusInput, setCustomFocusInput] = useState("");
  const [selectedDocId, setSelectedDocId] = useState("");
  const [runnerContext, setRunnerContext] = useState("");
  const [runnerSampleContext, setRunnerSampleContext] = useState("");
  const [runnerError, setRunnerError] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [activeRunResult, setActiveRunResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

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
      const [tmplRes, w, r, docs] = await Promise.all([
        workflowsApi.listTemplates().catch(() => ({ templates: [], active_model: "" })),
        workflowsApi.list(),
        workflowsApi.listRuns(),
        vaultApi.listAllDocuments().catch(() => []),
      ]);
      setTemplates(tmplRes?.templates || []);
      setActiveModel(tmplRes?.active_model || "");
      setWorkflows(w || []);
      setRuns(r || []);
      setVaultDocs(docs || []);
    } catch (err) {
      console.error("Failed to load workflows:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const findTemplateFor = (workflow) =>
    templates.find((t) => t.name.toLowerCase() === (workflow?.name || "").toLowerCase()) || null;

  const localizedTemplate = (name) => dict.workflows.templateMap?.[name] || null;
  const localizeFocusOption = (wfName, opt) => {
    const enOpts = translations.en.workflows.templateMap?.[wfName]?.focus_options;
    const targetOpts = localizedTemplate(wfName)?.focus_options;
    if (enOpts && targetOpts) {
      const idx = enOpts.indexOf(opt);
      if (idx >= 0 && targetOpts[idx]) return targetOpts[idx];
    }
    return opt;
  };
  const localizeSteps = (wfName, rawSteps) => {
    const mapped = localizedTemplate(wfName)?.step_labels;
    if (mapped && mapped.length > 0) return mapped;
    if (!rawSteps || rawSteps.length === 0) return dict.workflows.defaultSteps;
    const enDefault = translations.en.workflows.defaultSteps;
    return rawSteps.map((s, idx) =>
      s === enDefault[idx] ? dict.workflows.defaultSteps[idx] : s,
    );
  };

  const addWorkflowFromTemplate = async (t) => {
    setCreating(t.name);
    setError(null);
    try {
      await workflowsApi.create(t.name, t.category, t.description);
      await load();
      setTab("mine");
    } catch (err) {
      setError(err.message || "Failed to create workflow");
    } finally {
      setCreating(null);
    }
  };

  const handleCreateCustomWorkflow = async (e) => {
    e.preventDefault();
    if (!customName.trim() || creatingCustom) return;
    setCreatingCustom(true);
    setError(null);
    try {
      const focusOptions = customFocusText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      await workflowsApi.create({
        name: customName.trim(),
        category: customCategory,
        description: customDesc.trim() || null,
        focus_options: focusOptions.length > 0 ? focusOptions : null,
        prompt_template: customPrompt.trim() || null,
      });
      setShowCreateModal(false);
      setCustomName("");
      setCustomCategory("contracts");
      setCustomDesc("");
      setCustomFocusText("");
      setCustomPrompt("");
      await load();
      setTab("mine");
    } catch (err) {
      setError(err.message || "Failed to create custom workflow");
    } finally {
      setCreatingCustom(false);
    }
  };

  const openRunner = async (workflow, template = null) => {
    const tmpl = template || findTemplateFor(workflow);
    const stepLabels = workflow.step_labels || tmpl?.step_labels || ["Focus & Scope", "AI Analysis", "Report"];
    const options = workflow.focus_options || tmpl?.focus_options || [];
    const sampleCtx = tmpl?.sample_context || "";

    setActiveWorkflow(workflow);
    setRunnerSteps(stepLabels);
    setRunnerOptions(options);
    setRunnerFocus(options[0] || "__custom__");
    setCustomFocusInput("");
    setSelectedDocId("");
    setRunnerContext("");
    setRunnerSampleContext(sampleCtx);
    setRunnerError(null);
    setActiveRunResult(null);

    if (workflow?.id) {
      try {
        const detail = await workflowsApi.get(workflow.id);
        const concreteSteps = detail?.steps || [];
        if (concreteSteps.length > 0) {
          const labels = concreteSteps.map(
            (s) => s.collects_label || s.config?.title || s.type
          );
          const selStep = concreteSteps.find((s) => s.type === "selection");
          const stepOpts = (selStep?.config?.options || [])
            .map((o) => (typeof o === "string" ? o : o.label || o.value))
            .filter(Boolean);
          const promptStep = concreteSteps.find((s) => s.type === "prompt");
          setRunnerSteps(labels);
          if (stepOpts.length > 0) {
            setRunnerOptions(stepOpts);
            setRunnerFocus(stepOpts[0]);
          }
          if (promptStep?.config?.default_context) {
            setRunnerSampleContext(promptStep.config.default_context);
          }
        }
      } catch {
        // Keep metadata already loaded on workflow/template
      }
    }
  };

  const quickRunTemplate = async (t) => {
    setError(null);
    try {
      let wf = workflows.find((w) => w.name.toLowerCase() === t.name.toLowerCase());
      if (!wf) {
        wf = await workflowsApi.create(t.name, t.category, t.description);
        await load();
      }
      await openRunner(wf, t);
    } catch (err) {
      setError(err.message || "Failed to initialize workflow");
    }
  };

  const executeRun = async () => {
    if (!activeWorkflow || isRunning) return;
    const effectiveFocus =
      runnerFocus === "__custom__"
        ? customFocusInput.trim() || activeWorkflow.name
        : runnerFocus;

    if (!selectedDocId && !runnerContext.trim()) {
      setRunnerError(dict.workflows.inputRequired);
      return;
    }

    if (isListening) stopListening();
    clearSpeechError();
    setIsRunning(true);
    setRunnerError(null);
    setError(null);

    try {
      const inputs = {
        focus: effectiveFocus,
        matter_input: runnerContext.trim(),
        language: lang,
      };
      if (selectedDocId) {
        inputs.document_id = selectedDocId;
      }
      const run = await workflowsApi.startRun(activeWorkflow.id, inputs);
      setActiveRunResult(run);
      await load();
    } catch (err) {
      setRunnerError(err.message || "Workflow execution failed");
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

  const deleteHistoricalRun = async (runId, e) => {
    e.stopPropagation();
    if (!window.confirm(dict.workflows.confirmDeleteRun)) return;
    try {
      await workflowsApi.deleteRun(runId);
      setRuns((prev) => prev.filter((r) => r.id !== runId));
    } catch (err) {
      setError(err.message || "Failed to delete run");
    }
  };

  const viewHistoricalRun = (run) => {
    const wf = workflows.find((w) => w.id === run.workflow_id) || {
      name: run.collected_values?.workflow_name || "Workflow",
      id: run.workflow_id,
    };
    const tmpl = findTemplateFor(wf);
    const stepLabels =
      (run.collected_values?.steps || []).map((s) => s.label).filter(Boolean);
    setActiveWorkflow(wf);
    setRunnerSteps(
      stepLabels.length > 0
        ? stepLabels
        : wf.step_labels || tmpl?.step_labels || ["Focus & Scope", "AI Analysis", "Report"]
    );
    const opts = wf.focus_options || tmpl?.focus_options || [];
    setRunnerOptions(opts);
    const savedFocus = run.collected_values?.inputs?.focus || opts[0] || "";
    if (opts.includes(savedFocus)) {
      setRunnerFocus(savedFocus);
      setCustomFocusInput("");
    } else {
      setRunnerFocus("__custom__");
      setCustomFocusInput(savedFocus);
    }
    setSelectedDocId(run.collected_values?.document_id || "");
    setRunnerContext(run.collected_values?.inputs?.matter_input || "");
    setRunnerSampleContext(tmpl?.sample_context || "");
    setRunnerError(null);
    setActiveRunResult(run);
  };

  const handleExportPdf = async () => {
    const content = activeRunResult?.collected_values?.final_output || "";
    if (!content || exportingPdf) return;
    setExportingPdf(true);
    try {
      await chatApi.exportPdf({
        title: activeWorkflow?.name || "SpecterAI Workflow Report",
        content,
        language: lang,
      });
    } catch (err) {
      setRunnerError(err.message || dict.workflows.exportPdfFailed);
    } finally {
      setExportingPdf(false);
    }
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

        <div className="workflows-header-actions">
          <div className="workflows-tabs">
            <button
              className={`workflows-tab-btn ${tab === "templates" ? "active" : ""}`}
              onClick={() => setTab("templates")}
            >
              {dict.workflows.tabTemplates} ({templates.length})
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

          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreateModal(true)}
          >
            {dict.workflows.newWorkflow}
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
        loading && templates.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 14, padding: "32px 0", textAlign: "center" }}>
            {dict.workflows.loading}
          </div>
        ) : (
          <div className="workflows-grid">
            {templates.map((w) => {
              const loc = localizedTemplate(w.name);
              const dispName = loc?.name || w.name;
              const dispBadge = loc?.badge || dict.workflows.categories?.[w.category] || w.badge;
              const dispDesc = loc?.description || w.description;
              const dispSteps = loc?.step_labels || w.step_labels || dict.workflows.defaultSteps;
              return (
              <div key={w.name} className="card workflow-card" style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <div className="workflow-icon">{getWorkflowIcon(w.category, w.name)}</div>
                  <span className="workflow-cat-badge">{dispBadge}</span>
                </div>

                <h3 className="workflow-title" style={{ marginTop: 6 }}>{dispName}</h3>
                <p className="workflow-desc">{dispDesc}</p>

                {/* Pipeline Ribbon */}
                <div className="workflow-pipeline-ribbon">
                  {dispSteps.map((st, idx) => (
                    <span key={`${w.name}-${st}`} className="workflow-pipeline-node">
                      <span className="workflow-pipeline-num">{idx + 1}</span>
                      <span>{st}</span>
                      {idx < dispSteps.length - 1 && <span className="workflow-pipeline-arrow">→</span>}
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
                    disabled={creating === w.name}
                  >
                    {creating === w.name ? dict.workflows.adding : dict.workflows.useTemplate}
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )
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
            <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
              <button className="btn" onClick={() => setShowCreateModal(true)}>
                {dict.workflows.newWorkflow}
              </button>
              <button className="btn btn-primary" onClick={() => setTab("templates")}>
                {dict.workflows.browseTemplates}
              </button>
            </div>
          </div>
        ) : (
          <div className="workflows-grid">
            {workflows.map((w) => {
              const tmpl = findTemplateFor(w);
              const loc = localizedTemplate(w.name);
              const steps = localizeSteps(w.name, w.step_labels || tmpl?.step_labels);
              const runCount = runCountFor(w.id);

              return (
                <div key={w.id} className="card workflow-card" style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div className="workflow-icon">{getWorkflowIcon(w.category, w.name)}</div>
                    <span className="badge" style={{ background: "rgba(39, 174, 96, 0.1)", color: "#27ae60", fontSize: 11 }}>
                      {dict.workflows.activePipeline}
                    </span>
                  </div>

                  <h3 className="workflow-title" style={{ marginTop: 6 }}>{loc?.name || w.name}</h3>
                  <p className="workflow-desc">{loc?.description || w.description || tmpl?.description || dict.workflows.customFallbackDesc}</p>

                  <div className="workflow-pipeline-ribbon">
                    {steps.map((st, idx) => (
                      <span key={`${w.id}-${st}`} className="workflow-pipeline-node">
                        <span className="workflow-pipeline-num">{idx + 1}</span>
                        <span>{st}</span>
                        {idx < steps.length - 1 && <span className="workflow-pipeline-arrow">→</span>}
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
              const dateStr = new Date(r.created_at).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              });
              const output = r.collected_values?.final_output || "";
              const rawWfName = r.collected_values?.workflow_name || "";
              const wfName = (rawWfName && localizedTemplate(rawWfName)?.name) || rawWfName || dict.workflows.workflowExecutionFallback;
              const rawFocus = r.collected_values?.inputs?.focus;
              const focus = rawFocus ? localizeFocusOption(rawWfName, rawFocus) : dict.workflows.standardFocus;
              const docName = r.collected_values?.document_name;

              return (
                <div key={r.id} className="workflow-history-row">
                  <div style={{ flex: 1, minWidth: 0, paddingRight: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: 14 }}>{wfName}</strong>
                      <span className="badge badge-green" style={{ fontSize: 10 }}>{dict.workflows.completed}</span>
                      {docName && (
                        <span className="badge" style={{ fontSize: 10, background: "rgba(60, 42, 30, 0.08)", color: "var(--accent)" }}>
                          {docName}
                        </span>
                      )}
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{dateStr}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 4 }}>
                      {dict.workflows.parameter} <em>{focus}</em>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {output.slice(0, 150)}…
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                    <button
                      className="btn btn-sm"
                      style={{ color: "var(--red)" }}
                      onClick={(e) => deleteHistoricalRun(r.id, e)}
                    >
                      {dict.workflows.deleteRun}
                    </button>
                    <button className="btn btn-sm btn-primary" onClick={() => viewHistoricalRun(r)}>
                      {dict.workflows.viewOutput}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ─── CREATE CUSTOM WORKFLOW MODAL ─── */}
      {showCreateModal && (
        <div className="workflow-modal-overlay" onClick={() => !creatingCustom && setShowCreateModal(false)}>
          <div className="workflow-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="workflow-modal-header">
              <div>
                <h2 className="workflow-modal-title">{dict.workflows.createTitle}</h2>
                <div className="workflow-modal-subtitle">{dict.workflows.createSubtitle}</div>
              </div>
              <button
                className="btn btn-sm"
                onClick={() => !creatingCustom && setShowCreateModal(false)}
                disabled={creatingCustom}
              >
                ✕ {dict.workflows.close}
              </button>
            </div>

            <form onSubmit={handleCreateCustomWorkflow} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
              <div className="workflow-modal-body">
                <div>
                  <label className="workflow-input-label">{dict.workflows.wfName}</label>
                  <input
                    className="workflow-select"
                    style={{ cursor: "text" }}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={dict.workflows.wfNamePh}
                    required
                  />
                </div>

                <div>
                  <label className="workflow-input-label">{dict.workflows.wfCategory}</label>
                  <select
                    className="workflow-select"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                  >
                    {CATEGORY_KEYS.map((catVal) => (
                      <option key={catVal} value={catVal}>
                        {dict.workflows.categories[catVal]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="workflow-input-label">{dict.workflows.wfDesc}</label>
                  <input
                    className="workflow-select"
                    style={{ cursor: "text" }}
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    placeholder={dict.workflows.wfDescPh}
                  />
                </div>

                <div>
                  <label className="workflow-input-label">{dict.workflows.wfFocusOptions}</label>
                  <textarea
                    className="workflow-textarea"
                    style={{ minHeight: 80 }}
                    value={customFocusText}
                    onChange={(e) => setCustomFocusText(e.target.value)}
                    placeholder={dict.workflows.wfFocusOptionsPh}
                  />
                </div>

                <div>
                  <label className="workflow-input-label">{dict.workflows.wfPrompt}</label>
                  <textarea
                    className="workflow-textarea"
                    style={{ minHeight: 96 }}
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={dict.workflows.wfPromptPh}
                  />
                </div>
              </div>

              <div className="workflow-modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowCreateModal(false)}
                  disabled={creatingCustom}
                >
                  {dict.workflows.close}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creatingCustom || !customName.trim()}
                >
                  {creatingCustom ? dict.workflows.creatingBtn : dict.workflows.createBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── INTERACTIVE WORKFLOW RUNNER MODAL ─── */}
      {activeWorkflow && (
        <div className="workflow-modal-overlay" onClick={() => !isRunning && setActiveWorkflow(null)}>
          <div className="workflow-modal-box" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="workflow-modal-header">
              <div>
                <h2 className="workflow-modal-title">{localizedTemplate(activeWorkflow.name)?.name || activeWorkflow.name}</h2>
                <div className="workflow-modal-subtitle">
                  {localizedTemplate(activeWorkflow.name)?.description || activeWorkflow.description || dict.workflows.modalSubtitle}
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
                const localizedRunnerSteps = localizeSteps(activeWorkflow.name, runnerSteps);
                return (
                  <div className="workflow-step-tracker">
                    <div className="workflow-step-pill completed">
                      <div className="workflow-step-indicator">✓</div>
                      <span>1. {localizedRunnerSteps[0] || dict.workflows.defaultSteps[0]}</span>
                    </div>
                    <div className={`workflow-step-pill ${isRunning ? "running" : activeRunResult ? "completed" : ""}`}>
                      <div className="workflow-step-indicator">{activeRunResult ? "✓" : "2"}</div>
                      <span>2. {localizedRunnerSteps[1] || dict.workflows.defaultSteps[1]}</span>
                    </div>
                    <div className={`workflow-step-pill ${activeRunResult ? "completed" : ""}`}>
                      <div className="workflow-step-indicator">{activeRunResult ? "✓" : "3"}</div>
                      <span>3. {localizedRunnerSteps[2] || dict.workflows.defaultSteps[2]}</span>
                    </div>
                  </div>
                );
              })()}

              {runnerError && (
                <div style={{ color: "#c0392b", fontSize: 13, padding: "10px 14px", background: "rgba(192,57,43,0.08)", borderRadius: 8, border: "1px solid rgba(192,57,43,0.2)" }}>
                  {runnerError}
                </div>
              )}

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
                      {runnerOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {localizeFocusOption(activeWorkflow.name, opt)}
                        </option>
                      ))}
                      <option value="__custom__">{dict.workflows.customFocusPh}</option>
                    </select>
                    {runnerFocus === "__custom__" && (
                      <input
                        className="workflow-select"
                        style={{ marginTop: 8, cursor: "text" }}
                        value={customFocusInput}
                        onChange={(e) => setCustomFocusInput(e.target.value)}
                        placeholder={dict.workflows.customFocusPh}
                        disabled={isRunning}
                      />
                    )}
                  </div>

                  {vaultDocs.length > 0 && (
                    <div>
                      <label className="workflow-input-label">{dict.workflows.vaultDoc}</label>
                      <select
                        className="workflow-select"
                        value={selectedDocId}
                        onChange={(e) => {
                          setSelectedDocId(e.target.value);
                          setRunnerError(null);
                        }}
                        disabled={isRunning}
                      >
                        <option value="">{dict.workflows.vaultDocNone}</option>
                        {vaultDocs.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.filename}{doc.project_name ? ` (${doc.project_name})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <label className="workflow-input-label" style={{ marginBottom: 0 }}>{dict.workflows.matterContext}</label>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {runnerSampleContext && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setRunnerContext(runnerSampleContext);
                              setRunnerError(null);
                            }}
                            disabled={isRunning}
                          >
                            {dict.workflows.loadSample}
                          </button>
                        )}
                        {runnerContext && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setRunnerContext("")}
                            disabled={isRunning}
                          >
                            {dict.workflows.clearInput}
                          </button>
                        )}
                        <SpeechMicButton
                          size="sm"
                          isListening={isListening}
                          isTranscribing={isTranscribing}
                          onClick={toggleListening}
                          disabled={isRunning}
                        />
                      </div>
                    </div>
                    <div className="workflow-input-desc">
                      {dict.workflows.matterDescNew}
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
                      onChange={(e) => {
                        setRunnerContext(e.target.value);
                        if (runnerError) setRunnerError(null);
                      }}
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
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span className="badge badge-green">{dict.workflows.execComplete}</span>
                      {activeRunResult.collected_values?.document_name && (
                        <span className="badge" style={{ background: "rgba(60, 42, 30, 0.08)", color: "var(--accent)" }}>
                          {activeRunResult.collected_values.document_name}
                        </span>
                      )}
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {new Date(activeRunResult.created_at).toLocaleTimeString()}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => copyToClipboard(activeRunResult.collected_values?.final_output || "")}
                      >
                        {copied ? dict.workflows.copied : dict.workflows.copyOutput}
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={handleExportPdf}
                        disabled={exportingPdf}
                      >
                        {exportingPdf ? "…" : dict.workflows.exportPdf}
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
                    <WorkflowReportView
                      content={activeRunResult.collected_values?.final_output || ""}
                      noOutputText={dict.workflows.noOutput}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="workflow-modal-footer">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {dict.workflows.modelLabel}{" "}
                <strong>{activeRunResult?.collected_values?.model_used || activeModel || "Groq"}</strong>{" "}
                {dict.workflows.viaGroq}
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
