import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileSearch,
  FolderLock,
  GitBranch,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sparkles,
  Table2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

const smoothEase = [0.25, 0.1, 0.25, 1] as const;

type FeatureModule = {
  id: string;
  label: string;
  badge: string;
  title: string;
  summary: string;
  route: string;
  icon: typeof MessageSquareText;
  highlights: string[];
  previewTitle: string;
  previewSubtitle: string;
  previewItems: { title: string; meta: string; status: string }[];
};

const MODULES: FeatureModule[] = [
  {
    id: "assistant",
    label: "Assistant",
    badge: "Cited Legal Q&A",
    title: "AI Legal Assistant",
    summary:
      "Ask complex legal and compliance questions grounded in your uploaded Vault files and Indian statutory corpus, with persistent conversation threads and source citations.",
    route: "/assistant",
    icon: MessageSquareText,
    highlights: [
      "Scoped Q&A across specific Vault projects or full workspace",
      "Source-cited answers backed by Indian statutes & uploaded contracts",
      "Multi-turn thread history with instant context switching",
      "Fast synthesis powered by Groq LLM inference",
    ],
    previewTitle: "Thread: Series A Indemnity Review",
    previewSubtitle: "Grounded in Vault · MSA_Vendor_2026.pdf",
    previewItems: [
      {
        title: "Section 73 & 74 — Indian Contract Act, 1872",
        meta: "Statutory cap & liquidated damages enforceability",
        status: "Cited",
      },
      {
        title: "Clause 8.2 — Limitation of Liability",
        meta: "1-month fee cap flagged below standard 12-month floor",
        status: "Risk Flag",
      },
      {
        title: "Clause 15 — Governing Law & Seat",
        meta: "Foreign seat vs. domestic arbitration enforceability",
        status: "Reviewed",
      },
    ],
  },
  {
    id: "vault",
    label: "Vault",
    badge: "Document Dossiers",
    title: "Encrypted Legal Vault",
    summary:
      "Organize matter files into isolated project dossiers. Upload PDFs, Word documents, and text records with automatic text extraction, LLM type classification, and vector indexing.",
    route: "/vault",
    icon: FolderLock,
    highlights: [
      "Matter-based projects with private workspace isolation",
      "Automatic PDF, DOCX, DOC, and TXT parsing on upload",
      "Auto-tagging across Contracts, Governance, Employment & Tax",
      "Interactive frosted dossier inspection and instant file search",
    ],
    previewTitle: "Dossier: NeoScale Diligence Room",
    previewSubtitle: "4 indexed files · Auto-classified",
    previewItems: [
      {
        title: "Shareholders_Agreement_Final.pdf",
        meta: "Corporate Governance · Extracted & indexed",
        status: "Contracts",
      },
      {
        title: "Form_PAS3_Allotment_RoC.pdf",
        meta: "Statutory Filing · Companies Act 2013",
        status: "Regulatory",
      },
      {
        title: "ESOP_Trust_Deed_2025.docx",
        meta: "Employment · Vesting & grant schedule",
        status: "Employment",
      },
    ],
  },
  {
    id: "knowledge",
    label: "Knowledge",
    badge: "Indian Law Corpus",
    title: "Statutory Knowledge Base",
    summary:
      "Search across curated Indian statutory frameworks—IPC, CrPC, Indian Contract Act, Companies Act 2013, Constitution, and NI Act—or ingest custom internal legal playbooks.",
    route: "/knowledge",
    icon: BookOpen,
    highlights: [
      "Full-text & semantic search over Indian legal corpus",
      "One-click sample queries for common statutory sections",
      "Add custom jurisdiction notes, memos, and precedents",
      "Live corpus statistics and source management",
    ],
    previewTitle: "Query: Section 166 Companies Act, 2013",
    previewSubtitle: "Jurisdiction: India · Statutory Reference",
    previewItems: [
      {
        title: "Fiduciary Duties of Directors",
        meta: "Act in good faith to promote objects of the company",
        status: "Sec 166(2)",
      },
      {
        title: "Duty of Reasonable Care & Skill",
        meta: "Independent judgment and avoidance of undue gain",
        status: "Sec 166(3)",
      },
      {
        title: "Conflict of Interest Prohibition",
        meta: "Penalty between ₹1,00,000 and ₹5,00,000 for contravention",
        status: "Sec 166(7)",
      },
    ],
  },
  {
    id: "workflows",
    label: "Workflows",
    badge: "Multi-Step Pipelines",
    title: "Automated Legal Workflows",
    summary:
      "Run structured, repeatable legal analysis pipelines—from clause-by-clause Contract Review to Companies Act Due Diligence Checklists and SEBI/RBI/DPDP Compliance Audits.",
    route: "/workflows",
    icon: GitBranch,
    highlights: [
      "Pre-built templates for Contracts, M&A Diligence & Compliance",
      "Configurable multi-step blocks with custom focus prompts",
      "Executive-ready markdown reports generated per run",
      "Full run history and audit trail across your workspace",
    ],
    previewTitle: "Pipeline: DPDP Act 2023 Compliance Audit",
    previewSubtitle: "3-stage workflow execution",
    previewItems: [
      {
        title: "Step 1 · Regulatory Framework",
        meta: "Scope: Consent Notices, Fiduciary Duties & Transfers",
        status: "Complete",
      },
      {
        title: "Step 2 · Gap Analyzer",
        meta: "Scanned 14 clauses against MeitY rule requirements",
        status: "Complete",
      },
      {
        title: "Step 3 · Compliance Scorecard",
        meta: "2 remediation items · Executive report exported",
        status: "Ready",
      },
    ],
  },
  {
    id: "contracts",
    label: "Command Center",
    badge: "Telemetry & Playbooks",
    title: "Playbooks & Command Center",
    summary:
      "Define custom contract review playbooks, populate structured Review Tables across Vault documents, and track workspace-wide legal activity in real time.",
    route: "/dashboard",
    icon: BarChart3,
    highlights: [
      "Custom rule playbooks with automated verdict logic",
      "Structured extraction into multi-column Review Tables",
      "Real-time metrics for documents, threads, and workflow runs",
      "Audit event feed for team accountability",
    ],
    previewTitle: "Workspace Telemetry",
    previewSubtitle: "Live operational overview",
    previewItems: [
      {
        title: "Playbook Pass Rate",
        meta: "Automated clause checks against internal standards",
        status: "Tracked",
      },
      {
        title: "Review Table Extraction",
        meta: "Governing law, indemnity caps & renewal terms",
        status: "Structured",
      },
      {
        title: "Workspace Audit Log",
        meta: "Uploads, workflow runs & research events logged",
        status: "Live",
      },
    ],
  },
];

const CAPABILITIES = [
  {
    icon: Scale,
    title: "Grounded in Indian Law",
    description:
      "Purpose-built around Indian statutes—Companies Act 2013, Indian Contract Act 1872, DPDP Act 2023, SEBI LODR, RBI FEMA, and CrPC/IPC.",
  },
  {
    icon: ShieldCheck,
    title: "Workspace Isolation",
    description:
      "Every organization operates inside its own authenticated workspace with JWT-secured APIs and isolated Vault document collections.",
  },
  {
    icon: FileSearch,
    title: "Instant Document Ingestion",
    description:
      "Upload PDF, DOCX, or plain-text agreements and immediately extract text, auto-classify document types, and query inside Assistant.",
  },
  {
    icon: Table2,
    title: "Structured Review Tables",
    description:
      "Turn dozens of unstructured contracts into comparable rows and columns for diligence, renewal tracking, and liability audits.",
  },
  {
    icon: Sparkles,
    title: "Zero-Fluff Synthesis",
    description:
      "Clear legal memos and risk flags formatted cleanly with citations—built for founders, in-house counsel, and compliance teams.",
  },
  {
    icon: GitBranch,
    title: "Composable Workflows",
    description:
      "Start from battle-tested legal templates or assemble custom multi-step workflows tailored to your firm's review standards.",
  },
];

export default function Features() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [navScrolled, setNavScrolled] = useState(false);
  const [activeId, setActiveId] = useState(MODULES[0].id);

  useEffect(() => {
    window.scrollTo(0, 0);
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeModule = MODULES.find((m) => m.id === activeId) ?? MODULES[0];
  const ActiveIcon = activeModule.icon;

  return (
    <div className="landing min-h-screen flex flex-col bg-[#f5f1eb] text-[#1c1917]">
      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">
          SpecterAI
        </Link>
        <div className="nav-links">
          <Link to="/" className="nav-link">
            Home
          </Link>
          <Link to="/features" className="nav-link active">
            Features
          </Link>
          <Link to="/#services" className="nav-link">
            About
          </Link>
          <Link to="/contact" className="nav-link">
            Contact
          </Link>
        </div>
        <div
          className="nav-actions"
          style={{ display: "flex", alignItems: "center", gap: 10 }}
        >
          {isAuthenticated ? (
            <>
              <button
                className="nav-secondary-btn"
                onClick={() => navigate("/assistant")}
              >
                Dashboard ↗
              </button>
              <button
                className="nav-logout-btn"
                onClick={logout}
                title="Sign out"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <button
                className="nav-secondary-btn"
                onClick={() => navigate("/login")}
              >
                Log In
              </button>
              <button
                className="nav-cta-pill"
                onClick={() => navigate("/signup")}
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ---- MAIN CONTENT ---- */}
      <main className="flex-1 pt-28 pb-20">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: smoothEase }}
            className="inline-flex items-center px-4 py-1.5 rounded-full bg-[#ebe3d5] border border-[#3c2a1e]/20 mb-5"
          >
            <span className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold">
              Platform Capabilities
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: smoothEase }}
            style={{ fontFamily: "var(--font-heading)" }}
            className="text-4xl sm:text-5xl lg:text-6xl font-normal uppercase tracking-[0.04em] text-[#1c1917] max-w-4xl mx-auto"
          >
            Legal Intelligence Engineered for Precision
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: smoothEase }}
            className="mt-5 text-base sm:text-lg text-[#66615b] max-w-2xl mx-auto leading-relaxed"
          >
            From encrypted matter vaults to Indian statutory RAG and multi-step
            compliance workflows, SpecterAI unifies every stage of legal research
            and contract analysis.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: smoothEase }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? "/assistant" : "/signup")}
              className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#3c2a1e] hover:bg-[#2a1c14] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
            >
              {isAuthenticated ? "Open Workspace" : "Get Started"}
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-7 rounded-full border border-[#3c2a1e]/25 hover:border-[#3c2a1e] text-[#1c1917] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
            >
              Request Demo
            </Link>
          </motion.div>
        </section>

        {/* Interactive Module Spotlight */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-16">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              const isSelected = mod.id === activeModule.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveId(mod.id)}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.08em] transition-all cursor-pointer border",
                    isSelected
                      ? "bg-[#3c2a1e] text-[#faf7f2] border-[#3c2a1e] shadow-sm"
                      : "bg-[#faf7f2] text-[#66615b] border-[#3c2a1e]/15 hover:border-[#3c2a1e]/40 hover:text-[#1c1917]",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mod.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl border border-[#3c2a1e]/15 bg-[#faf7f2] shadow-[0_16px_48px_rgba(60,42,30,0.06)] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left details */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="inline-flex items-center gap-2 w-fit px-3.5 py-1 rounded-full bg-[#ebe3d5] text-[#3c2a1e] text-xs font-semibold uppercase tracking-[0.1em]">
                <ActiveIcon className="w-3.5 h-3.5" />
                {activeModule.badge}
              </div>

              <h2
                style={{ fontFamily: "var(--font-heading)" }}
                className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.03em] text-[#1c1917]"
              >
                {activeModule.title}
              </h2>

              <p className="text-sm sm:text-base text-[#66615b] leading-relaxed">
                {activeModule.summary}
              </p>

              <ul className="flex flex-col gap-3 mt-1">
                {activeModule.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[#1c1917]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#3c2a1e] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(isAuthenticated ? activeModule.route : "/login")
                  }
                  className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#3c2a1e] hover:bg-[#2a1c14] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer"
                >
                  {isAuthenticated
                    ? `Open ${activeModule.label}`
                    : `Try ${activeModule.label}`}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right preview panel */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#1a1613] text-[#faf7f2] p-5 sm:p-6 border border-[#3c2a1e]/30 shadow-[0_18px_40px_rgba(28,25,23,0.18)]">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#d4a96a] font-semibold">
                      {activeModule.label} Preview
                    </p>
                    <p className="text-base font-medium text-[#faf7f2] mt-1">
                      {activeModule.previewTitle}
                    </p>
                    <p className="text-xs text-white/60 mt-0.5">
                      {activeModule.previewSubtitle}
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center shrink-0">
                    <ActiveIcon className="w-4 h-4 text-[#d4a96a]" />
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-3">
                  {activeModule.previewItems.map((entry) => (
                    <div
                      key={entry.title}
                      className="rounded-xl bg-white/5 border border-white/8 px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#faf7f2] truncate">
                          {entry.title}
                        </p>
                        <p className="text-xs text-white/60 mt-0.5 truncate">
                          {entry.meta}
                        </p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#d4a96a]/15 text-[#d4a96a] border border-[#d4a96a]/30">
                        {entry.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Grid */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold mb-2">
              Why SpecterAI
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              Everything Legal Teams Need in One Workspace
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={cap.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.6,
                    delay: idx * 0.06,
                    ease: smoothEase,
                  }}
                  className="rounded-2xl border border-[#3c2a1e]/12 bg-[#faf7f2] p-6 flex flex-col gap-3 hover:border-[#3c2a1e]/30 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#ebe3d5] border border-[#3c2a1e]/15 flex items-center justify-center text-[#3c2a1e]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3
                    style={{
                      fontFamily: "var(--font-body)",
                      textTransform: "none",
                      letterSpacing: "normal",
                      color: "#1c1917",
                    }}
                    className="text-base font-semibold"
                  >
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#66615b] leading-relaxed">
                    {cap.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="rounded-3xl bg-[#3c2a1e] text-[#faf7f2] px-6 py-12 sm:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs uppercase tracking-[0.14em] text-[#d4a96a] font-semibold mb-2">
                Start Today
              </p>
              <h2
                style={{ fontFamily: "var(--font-heading)", color: "#faf7f2" }}
                className="text-2xl sm:text-3xl font-normal uppercase tracking-[0.04em]"
              >
                Bring AI Legal Clarity to Your Organization
              </h2>
              <p className="text-sm text-[#faf7f2]/75 mt-2">
                Create a private workspace in seconds or speak with our team
                about enterprise onboarding.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  navigate(isAuthenticated ? "/assistant" : "/signup")
                }
                className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#faf7f2] hover:bg-[#ebe3d5] text-[#1c1917] text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                {isAuthenticated ? "Go to Dashboard" : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center h-11 px-6 rounded-full border border-[#faf7f2]/30 hover:border-[#faf7f2] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ---- FOOTER ---- */}
      <footer className="landing-footer">
        <span className="footer-logo">SpecterAI</span>
        <div className="footer-links">
          <Link to="/" className="footer-link">
            Home
          </Link>
          <Link to="/features" className="footer-link">
            Features
          </Link>
          <Link to="/#services" className="footer-link">
            About
          </Link>
          <Link to="/contact" className="footer-link">
            Contact
          </Link>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
