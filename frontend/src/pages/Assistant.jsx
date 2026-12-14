import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { chatApi, triggerBlobDownload, vaultApi, knowledgeApi } from "../api/client";
import { buildClientPdfBlob } from "../lib/pdfFallback";
import { useLanguage } from "../context/LanguageContext";
import { useSpeechToText } from "../hooks/useSpeechToText";
import SpeechMicButton from "../components/SpeechMicButton";
import "./Assistant.css";

const QUICK_LEGAL_PROMPTS = [
  {
    category: "Companies Act",
    badge: "MCA",
    title: "Summarize Companies Act §166",
    prompt: "Summarize Section 166 of the Companies Act, 2013. What are the key statutory duties of a director and penalties for breach?",
  },
  {
    category: "Contract Law",
    badge: "Contract",
    title: "Analyze Non-Compete Enforceability (§27)",
    prompt: "Is a post-employment non-compete covenant enforceable under Section 27 of the Indian Contract Act, 1872? Cite key Supreme Court rulings.",
  },
  {
    category: "SEBI Compliance",
    badge: "SEBI",
    title: "SEBI LODR Board Prior Disclosures",
    prompt: "What are the mandatory prior disclosure timelines for board meetings considering financial results or dividends under SEBI LODR Regulation 29?",
  },
  {
    category: "Data Privacy",
    badge: "DPDP",
    title: "DPDP Act 2023 Fiduciary Duties",
    prompt: "What are the compliance duties of a Significant Data Fiduciary under the Digital Personal Data Protection Act, 2023, and what are the maximum statutory penalties?",
  },
  {
    category: "Fintech / RBI",
    badge: "RBI",
    title: "RBI Digital Lending & FLDG Norms",
    prompt: "Explain the Reserve Bank of India (RBI) guidelines on Digital Lending and First Loss Default Guarantee (FLDG) caps for Loan Service Providers.",
  },
  {
    category: "M&A Due Diligence",
    badge: "M&A",
    title: "Analyze Change of Control & Consent",
    prompt: "Find any change-of-control provisions in material contracts that could require consent, notice, or termination rights.",
  },
];

const SUGGESTIONS = [
  "Analyze change of control",
  "SEBI compliance checklist",
  "Draft NDA review table",
  "Summarize Companies Act §166",
];

export default function Assistant() {
  const { lang, dict } = useLanguage();
  const location = useLocation();
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [contextTab, setContextTab] = useState("outputs");
  const [error, setError] = useState(null);

  // Linked Vault Scope State (Harvey-style tag)
  const [linkedVault, setLinkedVault] = useState(null);

  // Toolbar & drawer states
  const [activeFlyout, setActiveFlyout] = useState(null); // "new" | "bookmarks" | "knowledge" | "vault" | null
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [improving, setImproving] = useState(false);
  const [pdfMode, setPdfMode] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState(null);
  const [openingPdfId, setOpeningPdfId] = useState(null);
  const [pdfPreview, setPdfPreview] = useState(null);
  const pdfPreviewUrlRef = useRef(null);
  const [copiedId, setCopiedId] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("specterai_bookmarks") || "[]");
    } catch {
      return [];
    }
  });

  // Vault & Knowledge drawer data
  const [vaultProjects, setVaultProjects] = useState([]);
  const [vaultDocuments, setVaultDocuments] = useState([]);
  const [knowledgeSources, setKnowledgeSources] = useState([]);
  const [searchingCorpus, setSearchingCorpus] = useState(false);
  const [corpusQuery, setCorpusQuery] = useState("");
  const [corpusResults, setCorpusResults] = useState([]);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);
  const skipThreadFetchRef = useRef(false);

  const {
    isListening,
    isTranscribing,
    interimText,
    speechError,
    clearSpeechError,
    toggleListening,
    stopListening,
  } = useSpeechToText((spoken) => {
    setInput((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
    textareaRef.current?.focus();
  });

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setSending(false);
  };

  const closePdfPreview = useCallback(() => {
    if (pdfPreviewUrlRef.current) {
      URL.revokeObjectURL(pdfPreviewUrlRef.current);
      pdfPreviewUrlRef.current = null;
    }
    setPdfPreview(null);
  }, []);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrlRef.current) {
        URL.revokeObjectURL(pdfPreviewUrlRef.current);
        pdfPreviewUrlRef.current = null;
      }
    };
  }, []);

  // Global escape key listener to stop generation or close PDF preview
  useEffect(() => {
    const onGlobalKey = (e) => {
      if (e.key === "Escape") {
        if (sending) {
          handleStop();
        } else if (pdfPreview) {
          closePdfPreview();
        }
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, [sending, pdfPreview, closePdfPreview]);

  // Load threads on mount
  useEffect(() => {
    chatApi.listThreads().then(setThreads).catch(() => setThreads([]));
  }, []);

  // Load vault projects, documents & knowledge sources on mount
  useEffect(() => {
    vaultApi.listProjects().then(setVaultProjects).catch(() => setVaultProjects([]));
    vaultApi.listAllDocuments().then(setVaultDocuments).catch(() => setVaultDocuments([]));
    knowledgeApi.listSources().then(setKnowledgeSources).catch(() => setKnowledgeSources([]));
  }, []);

  // Save bookmarks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("specterai_bookmarks", JSON.stringify(bookmarks));
    } catch (e) {
      console.error(e);
    }
  }, [bookmarks]);

  // Load messages when thread changes
  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }
    if (skipThreadFetchRef.current) {
      skipThreadFetchRef.current = false;
      return;
    }
    chatApi
      .getThread(activeThread.id)
      .then((data) => setMessages(data.messages || []))
      .catch(() => setMessages([]));
  }, [activeThread]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const rawContent = text || input.trim();
    if (!rawContent || sending) return;
    if (isListening) stopListening();
    clearSpeechError();

    // Build query with linked vault context if active
    const backendContent = linkedVault
      ? `[Scope / Matter: ${linkedVault.name}]\n\n${rawContent}`
      : rawContent;

    setInput("");
    setActiveFlyout(null);
    setSending(true);
    setError(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Immediately create user message object
    const userMsg = {
      id: "user-" + Date.now(),
      role: "user",
      content: rawContent,
      linkedScope: linkedVault?.name,
      created_at: new Date().toISOString(),
    };

    // Show user message in UI immediately
    setMessages((prev) => [...prev, userMsg]);

    try {
      let thread = activeThread;
      // Create new thread if none active
      if (!thread) {
        const titleText = rawContent.slice(0, 50);
        skipThreadFetchRef.current = true;
        thread = await chatApi.createThread(titleText, "assistant");
        setActiveThread(thread);
        setThreads((prev) => [thread, ...prev]);
      }

      // Send to backend and get response with abort signal and linked vault context
      await chatApi.sendMessage(
        thread.id,
        backendContent,
        controller.signal,
        linkedVault?.id || null,
        linkedVault?.name || null,
        lang,
        pdfMode ? "pdf" : "text"
      );
      // Reload messages to get full server response
      const data = await chatApi.getThread(thread.id);
      setMessages(data.messages || []);
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) {
        setMessages((prev) => {
          // Guarantee user message is present in thread view
          const hasUser = prev.some((m) => m.id === userMsg.id || (m.role === "user" && m.content === rawContent));
          const base = hasUser ? prev : [...prev, userMsg];
          return [
            ...base,
            {
              id: "stopped-" + Date.now(),
              role: "assistant",
              content: "⏹ Response generation stopped.",
              created_at: new Date().toISOString(),
            },
          ];
        });
      } else {
        setError(err.message || dict.assistant.failedSend);
      }
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape" && sending) {
      e.preventDefault();
      handleStop();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewThread = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (isListening) {
      stopListening();
    }
    clearSpeechError();
    setSending(false);
    setActiveThread(null);
    setMessages([]);
    setInput("");
    setLinkedVault(null);
    setPdfMode(false);
    setError(null);
    setActiveFlyout(null);
    setTimeout(() => textareaRef.current?.focus(), 0);
  }, [clearSpeechError, isListening, stopListening]);

  // Trigger a fresh thread whenever Sidebar "New Thread" is clicked
  const newThreadAt = location.state?.newThreadAt;
  const lastHandledNewThreadRef = useRef(null);
  useEffect(() => {
    if (newThreadAt && lastHandledNewThreadRef.current !== newThreadAt) {
      lastHandledNewThreadRef.current = newThreadAt;
      startNewThread();
    }
  }, [newThreadAt, startNewThread]);

  // Tool buttons action handlers
  const handleToolClick = (toolId) => {
    if (toolId === "new") {
      startNewThread();
      setActiveFlyout(activeFlyout === "new" ? null : "new");
    } else if (toolId === "panel") {
      setShowRightPanel(!showRightPanel);
    } else {
      setActiveFlyout(activeFlyout === toolId ? null : toolId);
    }
  };

  const copyMessage = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generatePdfFromText = async (title, content) => {
    const cleanTitle = (title || "").trim() || "SpecterAI Legal Document";
    try {
      return await chatApi.fetchExportPdf({
        title: cleanTitle,
        content,
        language: lang,
      });
    } catch (err) {
      const msgText = err instanceof Error ? err.message : "";
      if (msgText === "Session expired") {
        throw err;
      }
      return buildClientPdfBlob(cleanTitle, content || "");
    }
  };

  const resolveMessagePdfBlob = async (msg) => {
    const title = msg.pdf_title || activeThread?.title || "SpecterAI Legal Document";
    try {
      if (msg.id && !String(msg.id).startsWith("stopped-") && !String(msg.id).startsWith("user-")) {
        return await chatApi.fetchMessagePdf(msg.id);
      }
      return await chatApi.fetchExportPdf({
        title: msg.pdf_title || activeThread?.title || null,
        content: msg.content,
        language: lang,
      });
    } catch (err) {
      const msgText = err instanceof Error ? err.message : "";
      if (msgText === "Session expired") {
        throw err;
      }
      return buildClientPdfBlob(title, msg.content || "");
    }
  };

  const handleOpenPdf = async (msg, startEditing = false) => {
    if (!msg || openingPdfId === msg.id) return;
    const title = msg.pdf_title || activeThread?.title || "SpecterAI Legal Document";
    const content = msg.content || "";
    if (pdfPreviewUrlRef.current) {
      URL.revokeObjectURL(pdfPreviewUrlRef.current);
      pdfPreviewUrlRef.current = null;
    }
    setError(null);

    if (startEditing) {
      setPdfPreview({
        title,
        content,
        originalTitle: title,
        originalContent: content,
        draftTitle: title,
        draftContent: content,
        editing: true,
        url: null,
        blob: null,
        filename: null,
        loading: false,
        error: null,
      });
      return;
    }

    setOpeningPdfId(msg.id);
    setPdfPreview({
      title,
      content,
      originalTitle: title,
      originalContent: content,
      draftTitle: title,
      draftContent: content,
      editing: false,
      url: null,
      blob: null,
      filename: null,
      loading: true,
      error: null,
    });
    try {
      const { blob, filename } = await resolveMessagePdfBlob(msg);
      const url = URL.createObjectURL(blob);
      pdfPreviewUrlRef.current = url;
      setPdfPreview((prev) =>
        prev ? { ...prev, url, blob, filename, loading: false, error: null } : null,
      );
    } catch (err) {
      const msgText = err instanceof Error ? err.message : dict.assistant.failedOpenPdf;
      setPdfPreview((prev) =>
        prev ? { ...prev, loading: false, error: msgText } : null,
      );
      if (msgText === "Session expired") {
        setError(msgText);
      }
    } finally {
      setOpeningPdfId(null);
    }
  };

  const commitPdfEdits = async ({ download = false } = {}) => {
    if (!pdfPreview || pdfPreview.loading) return;
    const nextTitle = (pdfPreview.draftTitle || "").trim() || "SpecterAI Legal Document";
    const nextContent = pdfPreview.draftContent || "";
    if (!nextContent.trim()) {
      setPdfPreview((prev) =>
        prev ? { ...prev, error: dict.assistant.emptyPdfError } : null,
      );
      return;
    }

    const isUnchanged =
      nextTitle === pdfPreview.title &&
      nextContent === pdfPreview.content &&
      pdfPreview.url &&
      pdfPreview.blob;

    if (isUnchanged) {
      if (download) {
        triggerBlobDownload(pdfPreview.blob, pdfPreview.filename);
      } else {
        setPdfPreview((prev) => (prev ? { ...prev, editing: false, error: null } : null));
      }
      return;
    }

    setPdfPreview((prev) => (prev ? { ...prev, loading: true, error: null } : null));
    try {
      const { blob, filename } = await generatePdfFromText(nextTitle, nextContent);
      if (pdfPreviewUrlRef.current) {
        URL.revokeObjectURL(pdfPreviewUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      pdfPreviewUrlRef.current = url;
      setPdfPreview((prev) =>
        prev
          ? {
              ...prev,
              title: nextTitle,
              content: nextContent,
              draftTitle: nextTitle,
              url,
              blob,
              filename,
              loading: false,
              editing: download ? prev.editing : false,
              error: null,
            }
          : null,
      );
      if (download) {
        triggerBlobDownload(blob, filename);
      }
    } catch (err) {
      const msgText = err instanceof Error ? err.message : dict.assistant.failedUpdatePdf;
      setPdfPreview((prev) =>
        prev ? { ...prev, loading: false, error: msgText } : null,
      );
      if (msgText === "Session expired") {
        setError(msgText);
      }
    }
  };

  const handleDownloadPdf = async (msg) => {
    if (!msg || downloadingPdfId === msg.id) return;
    setDownloadingPdfId(msg.id);
    setError(null);
    try {
      const { blob, filename } = await resolveMessagePdfBlob(msg);
      triggerBlobDownload(blob, filename);
    } catch (err) {
      const msgText = err instanceof Error ? err.message : "";
      setError(msgText || dict.assistant.failedExportPdf);
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const toggleBookmark = (msg) => {
    setBookmarks((prev) => {
      const exists = prev.find((b) => b.id === msg.id);
      if (exists) {
        return prev.filter((b) => b.id !== msg.id);
      }
      return [
        {
          id: msg.id,
          content: msg.content,
          threadTitle: activeThread?.title || "Conversation",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const isBookmarked = (id) => bookmarks.some((b) => b.id === id);

  const handleCorpusSearch = async (e) => {
    e.preventDefault();
    if (!corpusQuery.trim()) return;
    setSearchingCorpus(true);
    try {
      const res = await knowledgeApi.query(corpusQuery, 3);
      setCorpusResults(res.results || []);
    } catch (err) {
      console.error("Corpus query failed:", err);
    } finally {
      setSearchingCorpus(false);
    }
  };

  // "✨ Improve" feature — turns rough queries into structured legal requests
  const handleImprovePrompt = () => {
    setImproving(true);
    const trimmed = input.trim().toLowerCase();

    let polished = "";
    if (!trimmed) {
      polished = linkedVault
        ? `Find any change-of-control provisions in ${linkedVault.name} that could require consent, notice, or termination rights.`
        : "Find any change-of-control provisions in material contracts that could require consent, notice, or termination rights.";
    } else if (trimmed.includes("control") || trimmed.includes("change")) {
      polished = "Find any change-of-control provisions in material contracts that could require consent, notice, or termination rights.";
    } else if (trimmed.includes("non compete") || trimmed.includes("27")) {
      polished = "Analyze the legal validity and enforceability of post-employment non-compete covenants under Section 27 of the Indian Contract Act, 1872, including judicial tests of reasonableness.";
    } else if (trimmed.includes("166") || trimmed.includes("director")) {
      polished = "Summarize Section 166 of the Companies Act, 2013. Detail statutory duties of directors, standard of care, and penal liabilities for non-compliance.";
    } else if (trimmed.includes("sebi") || trimmed.includes("lodr")) {
      polished = "Draft a comprehensive compliance checklist for listed entities under SEBI LODR Regulation 29 regarding prior board meeting disclosures.";
    } else {
      polished = `Conduct an in-depth legal analysis under Indian regulatory frameworks: ${input.trim()}. Cite applicable statutory provisions, landmark Supreme Court / High Court precedents, and provide risk recommendations.`;
    }

    setInput(polished);
    setTimeout(() => {
      setImproving(false);
      textareaRef.current?.focus();
    }, 250);
  };

  // Helper to cleanly parse inline formatting (**bold**, *italic*, `code`, [Source N])
  // Strips all unrendered asterisks and trailing symbols so raw '*' never shows in output.
  const renderInlineLegalText = (text) => {
    if (!text) return null;
    // Normalize malformed combined tokens like +* or *+
    let t = text.replace(/(?:\*[\s\t]*\+|\+[\s\t]*\*|\+[\s\t]*\+)/g, "**");
    // Clean dangling asterisks attached to colons like "Legacy:*" -> "Legacy:"
    t = t.replace(/:\*(?!\*)/g, ":");

    const tokens = [];
    const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`|\[Source\s+\d+\])/g;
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
        if (inner) {
          tokens.push(
            <strong key={key++} className="legal-bold">
              {inner}
            </strong>
          );
        }
      } else if (token.startsWith("*") && token.endsWith("*") && token.length >= 2) {
        const inner = token.slice(1, -1).replace(/^\*+|\*+$/g, "");
        if (inner) {
          tokens.push(
            <strong key={key++} className="legal-bold">
              {inner}
            </strong>
          );
        }
      } else if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
        tokens.push(
          <code key={key++} className="legal-code">
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith("[Source") && token.endsWith("]")) {
        tokens.push(
          <span key={key++} className="legal-citation-tag">
            {token}
          </span>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < t.length) {
      const plain = t.slice(lastIndex).replace(/\*/g, "");
      if (plain) tokens.push(plain);
    }
    return tokens;
  };

  // Renders an assistant message as an executive, polished legal opinion document
  const LegalResponseView = ({ content }) => {
    if (!content) return null;

    // Clean raw artifacts (hashes, strange bullet tokens, dangling asterisks)
    const cleaned = content
      .replace(/(?:\*[\s\t]*\+|\+[\s\t]*\*|\+[\s\t]*\+)/g, "**")
      .replace(/^([ \t]*)#{1,6}[ \t]+/gm, "$1### ")
      .replace(/:\*(?!\*)/g, ":");

    const lines = cleaned.split("\n");
    const blocks = [];
    let currentList = null;

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      // Skip empty lines or lone symbols without text (e.g. abandoned '•' or '*' bullet points)
      if (!trimmed || !/[A-Za-z0-9]/.test(trimmed)) {
        if (currentList) {
          blocks.push(currentList);
          currentList = null;
        }
        continue;
      }

      // Disclaimer check (e.g. *Disclaimer: ...*)
      if (/^[\*_]*(?:disclaimer|note of caution):/i.test(trimmed)) {
        if (currentList) {
          blocks.push(currentList);
          currentList = null;
        }
        const discText = trimmed
          .replace(/^[\*_]*(?:disclaimer|note of caution):?[\*_]*/i, "")
          .replace(/[\*_]+$/g, "")
          .trim();
        blocks.push({ type: "disclaimer", text: discText });
        continue;
      }

      // Headings (e.g. "### 5. Title", "5. **Title**", or standalone "**Title:**")
      const hashHeading = trimmed.match(/^#{1,6}\s*(.*)/);
      const numBoldHeading = trimmed.match(/^([0-9]+\.)\s*\*{1,2}([^*]+)\*{1,2}:?$/);
      const boldHeading = trimmed.match(/^\*{1,2}([^*]+)\*{1,2}:?$/);

      if (hashHeading || numBoldHeading || boldHeading) {
        if (currentList) {
          blocks.push(currentList);
          currentList = null;
        }
        let hText = "";
        if (hashHeading) {
          hText = hashHeading[1].replace(/\*/g, "").trim();
        } else if (numBoldHeading) {
          hText = `${numBoldHeading[1]} ${numBoldHeading[2]}`.replace(/\*/g, "").trim();
        } else if (boldHeading) {
          hText = boldHeading[1].replace(/\*/g, "").trim();
        }
        blocks.push({ type: "heading", text: hText });
        continue;
      }

      // Bullet items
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

      // Numbered items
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

      // Blockquote
      const quoteMatch = trimmed.match(/^>[ \t]+(.*)/);
      if (quoteMatch) {
        if (currentList) {
          blocks.push(currentList);
          currentList = null;
        }
        blocks.push({ type: "quote", text: quoteMatch[1] });
        continue;
      }

      // Paragraph
      if (currentList) {
        blocks.push(currentList);
        currentList = null;
      }
      blocks.push({ type: "paragraph", text: trimmed });
    }

    if (currentList) {
      blocks.push(currentList);
    }

    return (
      <div className="legal-response-view">
        {blocks.map((block, idx) => {
          if (block.type === "heading") {
            return (
              <h4 key={idx} className="legal-response-heading">
                {renderInlineLegalText(block.text)}
              </h4>
            );
          }
          if (block.type === "paragraph") {
            return (
              <p key={idx} className="legal-response-p">
                {renderInlineLegalText(block.text)}
              </p>
            );
          }
          if (block.type === "bullet") {
            return (
              <ul key={idx} className="legal-response-list">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="legal-response-list-item">
                    <span className="legal-bullet-dot" />
                    <span className="legal-item-content">{renderInlineLegalText(item)}</span>
                  </li>
                ))}
              </ul>
            );
          }
          if (block.type === "number") {
            return (
              <ol key={idx} className="legal-response-steps">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="legal-response-step">
                    <span className="legal-step-num">{item.num}</span>
                    <span className="legal-item-content">{renderInlineLegalText(item.text)}</span>
                  </li>
                ))}
              </ol>
            );
          }
          if (block.type === "quote") {
            return (
              <blockquote key={idx} className="legal-response-quote">
                {renderInlineLegalText(block.text)}
              </blockquote>
            );
          }
          if (block.type === "disclaimer") {
            return (
              <div key={idx} className="legal-response-disclaimer">
                <div className="legal-disclaimer-header">
                  <span className="legal-disclaimer-icon">⚖️</span>
                  <span className="legal-disclaimer-title">LEGAL ADVISORY NOTICE</span>
                </div>
                <p className="legal-disclaimer-body">{block.text}</p>
              </div>
            );
          }
          return null;
        })}
      </div>
    );
  };

  // Helper to cleanly parse and render message content
  const renderMessageContent = (msg) => {
    let content = msg.content || "";
    let scopeTag = msg.linkedScope;

    if (content.startsWith("[Scope / Matter:")) {
      const match = content.match(/^\[Scope \/ Matter:\s*([^\]]+)\]\s*\n\n([\s\S]*)$/);
      if (match) {
        scopeTag = match[1];
        content = match[2];
      }
    }

    const hasVaultSource = Array.isArray(msg.cited_sources) && msg.cited_sources.some((s) => s.source_id?.startsWith("vault:"));

    return (
      <div>
        {scopeTag && (
          <div style={{ marginBottom: 6 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                background: "rgba(60, 42, 30, 0.08)",
                padding: "2px 8px",
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600,
                color: "var(--accent)",
              }}
            >
              📁 {scopeTag}
            </span>
          </div>
        )}
        {msg.role === "assistant" ? (
          <LegalResponseView content={content} />
        ) : (
          <p style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 14, lineHeight: 1.6 }}>{content}</p>
        )}

        {/* Source citation badges */}
        {msg.role === "assistant" && Array.isArray(msg.cited_sources) && msg.cited_sources.length > 0 && (
          <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>Citations:</span>
            {msg.cited_sources.map((s, idx) => {
              const isVault = s.source_id?.startsWith("vault:");
              return (
                <span
                  key={idx}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: isVault ? "rgba(60, 42, 30, 0.07)" : "rgba(39, 174, 96, 0.08)",
                    border: `1px solid ${isVault ? "rgba(60, 42, 30, 0.18)" : "rgba(39, 174, 96, 0.22)"}`,
                    color: isVault ? "var(--text-main)" : "#27ae60",
                    padding: "3px 8px",
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 500,
                  }}
                  title={s.title}
                >
                  <span>{isVault ? "📄" : "⚖️"}</span>
                  <span style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {s.title}
                  </span>
                  <span style={{ fontSize: 9, opacity: 0.75, marginLeft: 2 }}>
                    {Math.round((s.score || 0.95) * 100)}%
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="assistant-layout">
      {/* ---- Main chat area ---- */}
      <div className="assistant-main">
        {/* Thread header */}
        <div className="thread-header">
          <div className="thread-header-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="3" width="18" height="18" rx="3" />
            </svg>
            <span className="thread-title">{activeThread?.title || "New Conversation"}</span>
            {activeThread && (
              <span className="thread-subtitle" style={{ cursor: "pointer" }} onClick={startNewThread}>
                + New thread
              </span>
            )}
          </div>
          <div className="thread-header-right">
            <button className="btn btn-sm" onClick={startNewThread}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              New
            </button>
          </div>
        </div>

        {/* Tool sidebar (Split View toggle only) */}
        <div className="thread-tools">
          {/* Split View Toggle */}
          <button
            className={`thread-tool-btn ${showRightPanel ? "active" : ""}`}
            title="Toggle Context Panel (Split View)"
            onClick={() => handleToolClick("panel")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
          </button>
        </div>

        {/* ─── FLYOUT DRAWERS FOR SIDEBAR TOOLS ─── */}
        {activeFlyout === "new" && (
          <div className="thread-tools-flyout">
            <div className="tools-flyout-header">
              <div>
                <div className="tools-flyout-title">Quick Prompts & Templates</div>
                <div className="tools-flyout-sub">Indian Corporate & Regulatory Practice</div>
              </div>
              <button className="tools-flyout-close" onClick={() => setActiveFlyout(null)}>✕</button>
            </div>
            <div className="tools-flyout-body">
              <button
                className="btn btn-sm btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => {
                  startNewThread();
                  setActiveFlyout(null);
                }}
              >
                + Start Fresh Blank Thread
              </button>

              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginTop: 4 }}>
                Ready-to-Run Legal Prompts
              </div>

              {QUICK_LEGAL_PROMPTS.map((p) => (
                <div
                  key={p.title}
                  className="flyout-item-card"
                  onClick={() => {
                    setInput(p.prompt);
                    setActiveFlyout(null);
                    textareaRef.current?.focus();
                  }}
                >
                  <div className="flyout-item-title">
                    <span>{p.title}</span>
                    <span className="badge" style={{ fontSize: 10 }}>{p.badge}</span>
                  </div>
                  <div className="flyout-item-desc">{p.prompt}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeFlyout === "bookmarks" && (
          <div className="thread-tools-flyout">
            <div className="tools-flyout-header">
              <div>
                <div className="tools-flyout-title">{dict.assistant.savedInsights} ({bookmarks.length})</div>
                <div className="tools-flyout-sub">{dict.assistant.savedInsightsSub}</div>
              </div>
              <button className="tools-flyout-close" onClick={() => setActiveFlyout(null)}>✕</button>
            </div>
            <div className="tools-flyout-body">
              {bookmarks.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 10px", color: "var(--text-muted)", fontSize: 13 }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>🔖</div>
                  {dict.assistant.noSavedInsights}
                </div>
              ) : (
                bookmarks.map((b) => (
                  <div key={b.id} className="flyout-item-card">
                    <div className="flyout-item-title">
                      <span>{b.threadTitle}</span>
                      <button
                        style={{ border: "none", background: "none", color: "var(--red)", cursor: "pointer", fontSize: 12 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setBookmarks((prev) => prev.filter((item) => item.id !== b.id));
                        }}
                      >
                        {dict.assistant.remove}
                      </button>
                    </div>
                    <div className="flyout-item-desc" style={{ maxHeight: 90, overflow: "hidden", textOverflow: "ellipsis" }}>
                      {b.content}
                    </div>
                    <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-sm"
                        style={{ padding: "2px 8px", fontSize: 11 }}
                        onClick={() => copyMessage(b.id, b.content)}
                      >
                        {copiedId === b.id ? dict.assistant.copied : dict.assistant.copy}
                      </button>
                      <button
                        className="btn btn-sm"
                        style={{ padding: "2px 8px", fontSize: 11 }}
                        onClick={() => {
                          setInput((prev) => (prev ? `${prev}\n\n[Reference]: ${b.content.slice(0, 300)}` : `[Reference]: ${b.content.slice(0, 300)}`));
                          setActiveFlyout(null);
                        }}
                      >
                        {dict.assistant.quoteInChat}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeFlyout === "knowledge" && (
          <div className="thread-tools-flyout">
            <div className="tools-flyout-header">
              <div>
                <div className="tools-flyout-title">{dict.assistant.statKnowledgeTitle}</div>
                <div className="tools-flyout-sub">{dict.assistant.statKnowledgeSub}</div>
              </div>
              <button className="tools-flyout-close" onClick={() => setActiveFlyout(null)}>✕</button>
            </div>
            <div className="tools-flyout-body">
              <div style={{ fontSize: 12, color: "var(--text-dim)", lineHeight: 1.5 }}>
                {dict.assistant.statKnowledgeIntro}
              </div>

              {[
                { name: "Companies Act, 2013 & MCA Circulars", status: "Active", count: "470 Sections" },
                { name: "SEBI (LODR & PIT) Regulations", status: "Active", count: "Regulations 1-100" },
                { name: "RBI Digital Lending & NBFC Norms", status: "Active", count: "Latest circulars" },
                { name: "DPDP Act, 2023 & IT Act", status: "Active", count: "44 Sections" },
                { name: "Indian Contract Act, 1872", status: "Active", count: "Sections 1-238" },
              ].map((s) => (
                <div key={s.name} className="flyout-item-card" style={{ cursor: "default" }}>
                  <div className="flyout-item-title">
                    <span>{s.name}</span>
                    <span className="badge badge-green" style={{ fontSize: 10 }}>● {s.status}</span>
                  </div>
                  <div className="flyout-item-desc">{s.count}</div>
                </div>
              ))}

              <form onSubmit={handleCorpusSearch} style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>
                  {dict.assistant.quickSearchCorpus}
                </div>
                <input
                  className="vault-search-input"
                  style={{ width: "100%", padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-elevated)", boxSizing: "border-box" }}
                  placeholder={dict.assistant.corpusSearchPh}
                  value={corpusQuery}
                  onChange={(e) => setCorpusQuery(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  style={{ width: "100%", marginTop: 6, justifyContent: "center" }}
                  disabled={searchingCorpus}
                >
                  {searchingCorpus ? dict.assistant.searching : dict.assistant.searchStatutes}
                </button>
              </form>

              {corpusResults.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {corpusResults.map((r, i) => (
                    <div key={i} className="flyout-item-card" onClick={() => setInput(`Explain this statutory provision: ${r.title || r.text?.slice(0, 100)}`)}>
                      <div className="flyout-item-title">{r.title || `Result ${i + 1}`}</div>
                      <div className="flyout-item-desc">{r.text?.slice(0, 150)}…</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VAULT REFERENCE FLYOUT DRAWER */}
        {activeFlyout === "vault" && (
          <div className="thread-tools-flyout">
            <div className="tools-flyout-header">
              <div>
                <div className="tools-flyout-title">{dict.assistant.linkVaultTitle}</div>
                <div className="tools-flyout-sub">{dict.assistant.linkVaultSub}</div>
              </div>
              <button className="tools-flyout-close" onClick={() => setActiveFlyout(null)}>✕</button>
            </div>
            <div className="tools-flyout-body">
              <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 8 }}>
                {dict.assistant.linkVaultDesc}
              </div>

              {/* Uploaded Documents List */}
              {vaultDocuments.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>
                    {dict.assistant.uploadedDocs} ({vaultDocuments.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {vaultDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="flyout-item-card"
                        onClick={() => {
                          setLinkedVault({ name: doc.filename, id: doc.project_id, docId: doc.id, type: "Document" });
                          setActiveFlyout(null);
                          if (!input.trim()) {
                            setInput(`Summarize key terms, parties, and obligations in ${doc.filename}.`);
                          }
                        }}
                      >
                        <div className="flyout-item-title">
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            📄 {doc.filename}
                          </span>
                          <span className="badge" style={{ fontSize: 10 }}>{doc.project_name || "Vault"}</span>
                        </div>
                        <div className="flyout-item-desc">
                          {dict.assistant.clickToLinkDoc}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Vault Projects List */}
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 6 }}>
                {dict.assistant.vaultMatters} ({vaultProjects.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {vaultProjects.map((p) => (
                  <div
                    key={p.id}
                    className="flyout-item-card"
                    onClick={() => {
                      setLinkedVault({ name: p.name, id: p.id, type: p.type || "Project" });
                      setActiveFlyout(null);
                      if (!input.trim()) {
                        setInput(`Find any change-of-control provisions in ${p.name} that could require consent, notice, or termination rights.`);
                      }
                    }}
                  >
                    <div className="flyout-item-title">
                      <span>📁 {p.name}</span>
                      <span className="badge" style={{ fontSize: 10 }}>{p.type || "Matter"}</span>
                    </div>
                    <div className="flyout-item-desc">
                      {dict.assistant.scopeQueryDesc}
                    </div>
                  </div>
                ))}
              </div>

              <a
                href="/vault"
                className="btn btn-sm"
                style={{ textAlign: "center", justifyContent: "center", marginTop: 10 }}
              >
                {dict.assistant.goToVault}
              </a>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="thread-messages">
          {messages.length === 0 && (
            <div style={{ color: "var(--text-muted)", fontSize: 14, textAlign: "center", marginTop: 40 }}>
              {dict.assistant.emptyChat}
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`message message-${msg.role}`}>
              {renderMessageContent(msg)}

              {msg.role === "assistant" && msg.output_format === "pdf" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "10px 14px",
                    marginTop: 14,
                    marginBottom: 4,
                    borderRadius: 10,
                    background: "rgba(60, 42, 30, 0.05)",
                    border: "1px solid rgba(60, 42, 30, 0.16)",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--accent)" }}>
                      📄 {dict.assistant.pdfReadyTitle}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2 }}>
                      {msg.pdf_title || activeThread?.title || "SpecterAI Legal Document"}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleOpenPdf(msg)}
                      disabled={openingPdfId === msg.id}
                      style={{ whiteSpace: "nowrap" }}
                    >
                      {openingPdfId === msg.id ? dict.assistant.openingPdf : dict.assistant.openPdf}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => handleDownloadPdf(msg)}
                      disabled={downloadingPdfId === msg.id}
                      style={{ whiteSpace: "nowrap" }}
                    >
                      {downloadingPdfId === msg.id ? dict.assistant.downloadingPdf : dict.assistant.downloadPdf}
                    </button>
                  </div>
                </div>
              )}

              {/* Message action buttons */}
              {msg.role === "assistant" && (
                <div className="message-actions">
                  <button
                    className="message-action-btn"
                    onClick={() => copyMessage(msg.id, msg.content)}
                  >
                    {copiedId === msg.id ? dict.assistant.copied : `📋 ${dict.assistant.copy}`}
                  </button>
                  <button
                    className="message-action-btn"
                    onClick={() => toggleBookmark(msg)}
                  >
                    {isBookmarked(msg.id) ? dict.assistant.saved : dict.assistant.save}
                  </button>
                  <button
                    className="message-action-btn"
                    onClick={() => handleOpenPdf(msg)}
                    disabled={openingPdfId === msg.id}
                  >
                    {openingPdfId === msg.id ? dict.assistant.openingPdf : `👁 ${dict.assistant.openPdf}`}
                  </button>
                  <button
                    className="message-action-btn"
                    onClick={() => handleOpenPdf(msg, true)}
                  >
                    {`✏️ ${dict.assistant.editPdf}`}
                  </button>
                  <button
                    className="message-action-btn"
                    onClick={() => handleDownloadPdf(msg)}
                    disabled={downloadingPdfId === msg.id}
                  >
                    {downloadingPdfId === msg.id ? dict.assistant.downloadingPdf : `📄 ${dict.assistant.downloadPdf}`}
                  </button>
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="message message-assistant" style={{ background: "rgba(60, 42, 30, 0.04)" }}>
              <div className="reasoning-indicator-wrap">
                <div className="reasoning-indicator-left">
                  <span className="reasoning-spinner" />
                  <p style={{ color: "var(--text-muted)", margin: 0, fontSize: 13 }}>
                    {dict.assistant.reasoning}
                  </p>
                </div>
                <button
                  type="button"
                  className="reasoning-stop-inline-btn"
                  onClick={handleStop}
                  title="Stop generating response"
                >
                  <span className="chat-stop-square-icon" style={{ width: 7, height: 7 }} />
                  <span>{dict.assistant.stop}</span>
                </button>
              </div>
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
            {dict.assistant.suggestions.map((s) => (
              <button key={s} className="suggestion-chip" onClick={() => sendMessage(s)}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="9" y1="21" x2="9" y2="9" />
                </svg>
                {s}
              </button>
            ))}
          </div>
        )}

        {/* ─── HARVEY-STYLE CHAT INPUT CARD (Matches User's Target Design Exactly) ─── */}
        <div className="chat-input-card">
          {/* Top Row: Linked Vault Scope Badge & PDF Mode Badge */}
          {(linkedVault || pdfMode) && (
            <div className="chat-input-tags">
              {linkedVault && (
                <span className="chat-vault-badge">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>{linkedVault.name}</span>
                  <button
                    type="button"
                    className="chat-vault-remove"
                    title={dict.assistant.removeLinkedScope}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLinkedVault(null);
                    }}
                  >
                    ✕
                  </button>
                </span>
              )}
              {pdfMode && (
                <span className="chat-vault-badge" style={{ borderColor: "rgba(60, 42, 30, 0.35)", background: "#faf7f2" }}>
                  <span>📄 {dict.assistant.pdfModeBadge}</span>
                  <button
                    type="button"
                    className="chat-vault-remove"
                    title={dict.assistant.pdfModeTitle}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPdfMode(false);
                    }}
                  >
                    ✕
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Live Speech-to-Text status / interim preview */}
          {(isListening || isTranscribing || speechError) && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                padding: "4px 10px",
                borderRadius: 8,
                fontSize: 12,
                background: speechError
                  ? "rgba(192, 57, 43, 0.08)"
                  : "rgba(60, 42, 30, 0.06)",
                color: speechError ? "#c0392b" : "var(--accent)",
              }}
            >
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {speechError
                  ? speechError
                  : isTranscribing
                    ? dict.speech.transcribing
                    : interimText || dict.speech.listening}
              </span>
              {speechError && (
                <button
                  type="button"
                  onClick={clearSpeechError}
                  style={{ border: "none", background: "none", color: "inherit", cursor: "pointer", fontSize: 12 }}
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {/* Middle Row: Multi-line Textarea */}
          <textarea
            ref={textareaRef}
            className="chat-card-textarea"
            rows={2}
            placeholder={
              sending
                ? dict.assistant.placeholderSending
                : pdfMode
                  ? dict.assistant.placeholderPdf
                  : linkedVault
                    ? `Find any change-of-control provisions in ${linkedVault.name} that could require consent, notice, or termination rights...`
                    : dict.assistant.placeholderDefault
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />

          {/* Bottom Row: Actions Toolbar */}
          <div className="chat-card-bottom">
            {/* Left Action Buttons: Files, Sources, Improve */}
            <div className="chat-card-actions-left">
              <button
                type="button"
                className={`chat-action-pill ${activeFlyout === "vault" || linkedVault ? "active" : ""}`}
                onClick={() => setActiveFlyout(activeFlyout === "vault" ? null : "vault")}
                title="Link files from Virtual Data Room"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                {dict.assistant.filesBtn}
              </button>

              <button
                type="button"
                className={`chat-action-pill ${activeFlyout === "knowledge" ? "active" : ""}`}
                onClick={() => setActiveFlyout(activeFlyout === "knowledge" ? null : "knowledge")}
                title="Browse & ground in Indian Statutory Corpus"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="21" x2="21" y2="21" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <polyline points="5 6 12 3 19 6" />
                  <line x1="4" y1="10" x2="4" y2="21" />
                  <line x1="20" y1="10" x2="20" y2="21" />
                  <line x1="8" y1="14" x2="8" y2="17" />
                  <line x1="12" y1="14" x2="12" y2="17" />
                  <line x1="16" y1="14" x2="16" y2="17" />
                </svg>
                {dict.assistant.sourcesBtn}
              </button>

              <button
                type="button"
                className="chat-action-pill"
                onClick={handleImprovePrompt}
                disabled={improving}
                title="Improve query with legal precision"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {improving ? dict.assistant.improving : dict.assistant.improveBtn}
              </button>

              <button
                type="button"
                className={`chat-action-pill ${pdfMode ? "active" : ""}`}
                onClick={() => setPdfMode((prev) => !prev)}
                title={dict.assistant.pdfModeTitle}
                aria-pressed={pdfMode}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <polyline points="9 15 12 18 15 15" />
                </svg>
                {dict.assistant.pdfModeBtn}
              </button>
            </div>

            {/* Right Action Icons: Reasoning atom, Sliders filter, and Arrow send / Stop button */}
            <div className="chat-card-actions-right">
              {sending ? (
                <button
                  type="button"
                  className="chat-stop-btn"
                  onClick={handleStop}
                  title="Stop generating answer (Esc)"
                >
                  <span className="chat-stop-square-icon" />
                  <span>{dict.assistant.stop}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="chat-icon-action"
                    title="Deep Legal Reasoning (openai/gpt-oss-120b on Groq)"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="12" r="3" />
                      <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(45 12 12)" />
                      <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-45 12 12)" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="chat-icon-action"
                    title="Statutory Corpus Filter & Tuning"
                    onClick={() => setActiveFlyout(activeFlyout === "knowledge" ? null : "knowledge")}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="4" y1="21" x2="4" y2="14" />
                      <line x1="4" y1="10" x2="4" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12" y2="3" />
                      <line x1="20" y1="21" x2="20" y2="16" />
                      <line x1="20" y1="12" x2="20" y2="3" />
                      <line x1="1" y1="14" x2="7" y2="14" />
                      <line x1="9" y1="8" x2="15" y2="8" />
                      <line x1="17" y1="16" x2="23" y2="16" />
                    </svg>
                  </button>

                  <SpeechMicButton
                    isListening={isListening}
                    isTranscribing={isTranscribing}
                    onClick={toggleListening}
                    disabled={sending}
                  />

                  <button
                    type="button"
                    className="chat-send-square-btn"
                    disabled={!input.trim()}
                    onClick={() => sendMessage()}
                    title="Send Legal Query (Enter)"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---- Right panel (toggleable) ---- */}
      {showRightPanel && (
        <div className="assistant-panel">
          {/* Thread history */}
          <div className="panel-section">
            <div className="panel-section-header">
              <span className="panel-section-title">{dict.assistant.threads}</span>
              <span className="panel-progress-count">{threads.length} {dict.assistant.totalSuffix}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {threads.length === 0 && (
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{dict.assistant.noThreads}</span>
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
                  {t.title || dict.assistant.untitledThread}
                </button>
              ))}
            </div>
          </div>

          {/* Context */}
          <div className="panel-section">
            <div className="panel-section-header">
              <span className="panel-section-title">{dict.assistant.context}</span>
            </div>
            <div className="context-tabs">
              <button
                className={`context-tab ${contextTab === "outputs" ? "active" : ""}`}
                onClick={() => setContextTab("outputs")}
              >
                {dict.assistant.outputs}
              </button>
              <button
                className={`context-tab ${contextTab === "sources" ? "active" : ""}`}
                onClick={() => setContextTab("sources")}
              >
                {dict.assistant.sourcesBtn}
              </button>
            </div>
            <div style={{ marginTop: 8 }}>
              {linkedVault && (
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", marginBottom: 6 }}>
                  {dict.assistant.linkedScope} {linkedVault.type === "Document" ? "📄" : "📁"} {linkedVault.name}
                </div>
              )}

              {contextTab === "sources" ? (
                <div>
                  {(() => {
                    const latestWithSources = [...messages].reverse().find(
                      (m) => m.role === "assistant" && Array.isArray(m.cited_sources) && m.cited_sources.length > 0
                    );
                    const sources = latestWithSources?.cited_sources || [];
                    if (sources.length === 0) {
                      return (
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {linkedVault ? linkedVault.name : dict.assistant.defaultSourcesNote}
                        </div>
                      );
                    }
                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                        {sources.map((src, i) => (
                          <div
                            key={i}
                            style={{
                              padding: "6px 8px",
                              background: "rgba(60, 42, 30, 0.04)",
                              borderRadius: 4,
                              fontSize: 11,
                              border: "1px solid rgba(60, 42, 30, 0.08)",
                            }}
                          >
                            <div style={{ fontWeight: 600, color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {src.source_id?.startsWith("vault:") ? "📄 " : "⚖️ "}
                              {src.title}
                            </div>
                            <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
                              {dict.assistant.relevanceScore} {Math.round((src.score || 0.95) * 100)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {messages.length > 0 ? dict.assistant.outputsActive : dict.assistant.noOutputs}
                </div>
              )}
            </div>
          </div>

          {/* Properties */}
          <div className="panel-section">
            <div className="panel-section-header">
              <span className="panel-section-title">{dict.assistant.properties}</span>
            </div>
            <div className="property-rows">
              <div className="property-row">
                <span className="property-label">{dict.assistant.agent}</span>
                <span className="property-value">
                  <span className="property-dot" style={{ background: "#3c2a1e" }} /> SpecterAI
                </span>
              </div>
              <div className="property-row">
                <span className="property-label">{dict.assistant.knowledgeProp}</span>
                <span className="property-value">
                  <span className="badge badge-green">{dict.assistant.indianStatutes}</span>
                </span>
              </div>
              <div className="property-row">
                <span className="property-label">{dict.assistant.model}</span>
                <span className="property-value">
                  <span className="property-dot" style={{ background: "#d4a96a" }} /> openai/gpt-oss-120b
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {pdfPreview && (
        <div className="pdf-preview-overlay" onClick={closePdfPreview}>
          <div className="pdf-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pdf-preview-header">
              <div className="pdf-preview-title-wrap">
                <span className="pdf-preview-badge">PDF</span>
                <span className="pdf-preview-title">
                  {pdfPreview.editing ? pdfPreview.draftTitle || pdfPreview.title : pdfPreview.title}
                </span>
              </div>
              <div className="pdf-preview-actions">
                {!pdfPreview.editing ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        setPdfPreview((prev) =>
                          prev
                            ? {
                                ...prev,
                                editing: true,
                                draftTitle: prev.title,
                                draftContent: prev.content,
                                error: null,
                              }
                            : null,
                        )
                      }
                      disabled={pdfPreview.loading}
                    >
                      {dict.assistant.edit}
                    </button>
                    {pdfPreview.url && (
                      <a
                        href={pdfPreview.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                      >
                        {dict.assistant.openInNewTab}
                      </a>
                    )}
                    {pdfPreview.blob && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => triggerBlobDownload(pdfPreview.blob, pdfPreview.filename)}
                      >
                        {dict.assistant.downloadPdf}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {(pdfPreview.draftTitle !== pdfPreview.originalTitle ||
                      pdfPreview.draftContent !== pdfPreview.originalContent) && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          setPdfPreview((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  draftTitle: prev.originalTitle,
                                  draftContent: prev.originalContent,
                                  error: null,
                                }
                              : null,
                          )
                        }
                        disabled={pdfPreview.loading}
                      >
                        {dict.assistant.resetEdits}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => commitPdfEdits({ download: false })}
                      disabled={pdfPreview.loading}
                    >
                      {pdfPreview.loading ? dict.assistant.updatingPdf : dict.assistant.previewPdf}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => commitPdfEdits({ download: true })}
                      disabled={pdfPreview.loading}
                    >
                      {pdfPreview.loading ? dict.assistant.updatingPdf : dict.assistant.downloadPdf}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="pdf-preview-close"
                  onClick={closePdfPreview}
                  title={dict.assistant.closePreview}
                  aria-label={dict.assistant.closePreview}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="pdf-preview-body">
              {pdfPreview.editing ? (
                <div className="pdf-editor-wrap">
                  <div className="pdf-editor-hint">{dict.assistant.editPdfHint}</div>
                  {pdfPreview.error && (
                    <div className="pdf-editor-error">{pdfPreview.error}</div>
                  )}
                  <label className="pdf-editor-field">
                    <span className="pdf-editor-label">{dict.assistant.docTitleLabel}</span>
                    <input
                      type="text"
                      className="pdf-editor-input"
                      value={pdfPreview.draftTitle}
                      onChange={(e) =>
                        setPdfPreview((prev) =>
                          prev ? { ...prev, draftTitle: e.target.value, error: null } : null,
                        )
                      }
                      disabled={pdfPreview.loading}
                    />
                  </label>
                  <label className="pdf-editor-field pdf-editor-field-grow">
                    <span className="pdf-editor-label">{dict.assistant.docContentLabel}</span>
                    <textarea
                      className="pdf-editor-textarea"
                      value={pdfPreview.draftContent}
                      onChange={(e) =>
                        setPdfPreview((prev) =>
                          prev ? { ...prev, draftContent: e.target.value, error: null } : null,
                        )
                      }
                      disabled={pdfPreview.loading}
                    />
                  </label>
                </div>
              ) : (
                <>
                  {pdfPreview.loading && (
                    <div className="pdf-preview-status">
                      <span className="reasoning-spinner" />
                      <span>{dict.assistant.openingPdf}</span>
                    </div>
                  )}
                  {pdfPreview.error && (
                    <div className="pdf-preview-status pdf-preview-error">
                      {pdfPreview.error}
                    </div>
                  )}
                  {pdfPreview.url && !pdfPreview.loading && (
                    <iframe
                      className="pdf-preview-frame"
                      src={pdfPreview.url}
                      title={pdfPreview.title}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
