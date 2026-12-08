import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookMarked,
  Building2,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Lock,
  Scale,
  Shield,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

const smoothEase = [0.25, 0.1, 0.25, 1] as const;

const METRICS = [
  { value: "60+ yrs", label: "Combined legal & statutory reference depth" },
  { value: "10,000+", label: "Compliance & contract queries powered" },
  { value: "24/7", label: "Always-on AI legal workspace availability" },
];

const PRINCIPLES = [
  {
    icon: BookMarked,
    title: "Citation-First Research",
    description:
      "Every insight is anchored to Indian statutory sections, regulatory circulars, or exact clauses inside your uploaded Vault documents—never ungrounded guesswork.",
  },
  {
    icon: Lock,
    title: "Privileged by Design",
    description:
      "Each organization operates inside an isolated workspace with private document vaults, scoped retrieval, and encrypted transport.",
  },
  {
    icon: Scale,
    title: "Built for Indian Practice",
    description:
      "Tuned around Indian corporate, commercial, employment, and data-protection law so startups and MSMEs get locally accurate guidance.",
  },
];

const PRACTICE_FRAMEWORKS = [
  {
    icon: Building2,
    title: "Corporate & Governance",
    statutes: "Companies Act 2013 · RoC Filings · Board & SHA Audits",
    detail:
      "Streamline diligence on share allotments, PAS-3 filings, director duties under Section 166, and cap-table governance.",
  },
  {
    icon: FileCheck2,
    title: "Commercial Contracts",
    statutes: "Indian Contract Act 1872 · MSAs · Vendor & SaaS Terms",
    detail:
      "Identify liability caps, one-sided termination clauses, indemnity imbalances, and foreign-seat arbitration risks in seconds.",
  },
  {
    icon: Shield,
    title: "Data & Digital Regulation",
    statutes: "DPDP Act 2023 · IT Act · Consent & Cross-Border Rules",
    detail:
      "Audit privacy notices, data fiduciary obligations, and vendor processing addenda against evolving Indian rules.",
  },
  {
    icon: Landmark,
    title: "Regulatory & Financial",
    statutes: "SEBI LODR · RBI FEMA · Negotiable Instruments Act",
    detail:
      "Accelerate compliance reviews across statutory notices, cheque dishonour remedies under Section 138, and FEMA reporting.",
  },
];

const APPROACH_STEPS = [
  {
    step: "01",
    title: "Ingest & Organize",
    description:
      "Upload PDFs, Word contracts, and statutory memos into matter-specific Vault projects with automated parsing and classification.",
  },
  {
    step: "02",
    title: "Ground & Analyze",
    description:
      "Pair your private records with our Indian legal corpus to run cited research threads, playbook checks, and compliance audits.",
  },
  {
    step: "03",
    title: "Review & Act",
    description:
      "Surface flagged clauses, structured Review Tables, and executive workflow reports ready for founders and legal counsel.",
  },
];

export default function About() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [navScrolled, setNavScrolled] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
          <Link to="/features" className="nav-link">
            Features
          </Link>
          <Link to="/about" className="nav-link active">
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
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: smoothEase }}
              className="lg:col-span-7 flex flex-col gap-5"
            >
              <div className="inline-flex items-center w-fit px-4 py-1.5 rounded-full bg-[#ebe3d5] border border-[#3c2a1e]/20">
                <span className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold">
                  About SpecterAI
                </span>
              </div>

              <h1
                style={{ fontFamily: "var(--font-heading)" }}
                className="text-4xl sm:text-5xl lg:text-[54px] font-normal uppercase tracking-[0.04em] leading-[1.08] text-[#1c1917]"
              >
                Institutional Legal Intelligence for Growing India
              </h1>

              <p className="text-base sm:text-lg text-[#66615b] leading-relaxed max-w-xl">
                SpecterAI was built to close the gap between fast-moving Indian
                startups, MSMEs, and the complex regulatory and contractual
                landscape they navigate every day.
              </p>

              <p className="text-sm sm:text-base text-[#66615b] leading-relaxed max-w-xl">
                By uniting Retrieval-Augmented Generation over Indian statutes
                with private document Vaults and automated legal workflows, we
                help founders, compliance leads, and legal teams move from raw
                clauses to verified answers in minutes.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#3c2a1e] hover:bg-[#2a1c14] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                >
                  Explore Features
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center h-11 px-7 rounded-full border border-[#3c2a1e]/25 hover:border-[#3c2a1e] text-[#1c1917] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                >
                  Talk to Our Team
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.15, ease: smoothEase }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-3xl overflow-hidden border border-[#3c2a1e]/15 bg-[#ebe3d5] shadow-[0_20px_50px_rgba(60,42,30,0.1)]">
                <img
                  src="/attorney2.png"
                  alt="Legal review and compliance workspace"
                  className="w-full h-[380px] sm:h-[430px] object-cover object-top"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/75 via-[#1c1917]/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-[#faf7f2]/95 backdrop-blur-sm border border-[#3c2a1e]/15 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#3c2a1e] font-semibold">
                      Always-On Legal Desk
                    </p>
                    <p className="text-sm font-medium text-[#1c1917] mt-0.5">
                      Grounded in Indian statutory &amp; contract law
                    </p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#3c2a1e] shrink-0" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Metrics strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-14">
            {METRICS.map((item) => (
              <div
                key={item.value}
                className="rounded-2xl border border-[#3c2a1e]/12 bg-[#faf7f2] px-6 py-5"
              >
                <p
                  style={{ fontFamily: "var(--font-heading)" }}
                  className="text-3xl text-[#3c2a1e] tracking-[0.02em]"
                >
                  {item.value}
                </p>
                <p className="text-sm text-[#66615b] mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Principles */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold mb-2">
              Our Principles
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              Built Around Trust, Rigor, and Jurisdiction
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRINCIPLES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.6,
                    delay: idx * 0.08,
                    ease: smoothEase,
                  }}
                  className="rounded-2xl border border-[#3c2a1e]/12 bg-[#faf7f2] p-6 flex flex-col gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#ebe3d5] border border-[#3c2a1e]/15 flex items-center justify-center text-[#3c2a1e]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-base font-semibold text-[#1c1917]">
                    {item.title}
                  </p>
                  <p className="text-sm text-[#66615b] leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Regulatory & Practice Coverage */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="rounded-3xl border border-[#3c2a1e]/15 bg-[#faf7f2] p-6 sm:p-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold mb-2">
                  Domain Coverage
                </p>
                <h2
                  style={{ fontFamily: "var(--font-heading)" }}
                  className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
                >
                  Indian Legal &amp; Regulatory Scope
                </h2>
              </div>
              <p className="text-sm text-[#66615b] max-w-md">
                Every workspace pairs your private contracts with structured
                Indian legal knowledge across four core practice pillars.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PRACTICE_FRAMEWORKS.map((fw) => {
                const Icon = fw.icon;
                return (
                  <div
                    key={fw.title}
                    className="rounded-2xl border border-[#3c2a1e]/12 bg-[#f5f1eb]/75 p-5 flex gap-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#faf7f2] border border-[#3c2a1e]/15 flex items-center justify-center text-[#3c2a1e] shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-[#1c1917]">
                        {fw.title}
                      </p>
                      <p className="text-xs font-medium text-[#3c2a1e] mt-0.5">
                        {fw.statutes}
                      </p>
                      <p className="text-sm text-[#66615b] leading-relaxed mt-2">
                        {fw.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold mb-2">
              How SpecterAI Works
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              From Raw Agreements to Actionable Clarity
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {APPROACH_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#3c2a1e]/12 bg-[#faf7f2] p-6 flex flex-col gap-3"
              >
                <span
                  style={{ fontFamily: "var(--font-heading)" }}
                  className="text-2xl text-[#3c2a1e]"
                >
                  {item.step}
                </span>
                <p className="text-base font-semibold text-[#1c1917]">
                  {item.title}
                </p>
                <p className="text-sm text-[#66615b] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="rounded-3xl bg-[#3c2a1e] text-[#faf7f2] px-6 py-12 sm:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs uppercase tracking-[0.14em] text-[#d4a96a] font-semibold mb-2">
                Get Started
              </p>
              <h2
                style={{ fontFamily: "var(--font-heading)", color: "#faf7f2" }}
                className="text-2xl sm:text-3xl font-normal uppercase tracking-[0.04em]"
              >
                Ready to Transform How Your Team Researches Law?
              </h2>
              <p className="text-sm text-[#faf7f2]/75 mt-2">
                Launch your SpecterAI workspace or reach out for a tailored
                walkthrough with our team.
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
                {isAuthenticated ? "Open Dashboard" : "Create Workspace"}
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
          <Link to="/about" className="footer-link">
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
