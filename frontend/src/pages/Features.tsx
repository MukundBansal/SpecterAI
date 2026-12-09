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
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "./Home.css";

const smoothEase = [0.25, 0.1, 0.25, 1] as const;

const MODULE_ICONS: Record<string, typeof MessageSquareText> = {
  assistant: MessageSquareText,
  vault: FolderLock,
  knowledge: BookOpen,
  workflows: GitBranch,
  contracts: BarChart3,
};

const CAPABILITY_ICONS = [
  Scale,
  ShieldCheck,
  FileSearch,
  Table2,
  Sparkles,
  GitBranch,
];

export default function Features() {
  const { isAuthenticated, logout } = useAuth();
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const [navScrolled, setNavScrolled] = useState(false);
  const [activeId, setActiveId] = useState("assistant");

  useEffect(() => {
    window.scrollTo(0, 0);
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const modules = dict.features.modules;
  const activeModule = modules.find((m) => m.id === activeId) ?? modules[0];
  const ActiveIcon = MODULE_ICONS[activeModule.id] ?? MessageSquareText;

  return (
    <div className="landing min-h-screen flex flex-col bg-[#f5f1eb] text-[#1c1917]">
      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">
          SpecterAI
        </Link>
        <div className="nav-links">
          <Link to="/" className="nav-link">
            {dict.nav.home}
          </Link>
          <Link to="/features" className="nav-link active">
            {dict.nav.features}
          </Link>
          <Link to="/about" className="nav-link">
            {dict.nav.about}
          </Link>
          <Link to="/contact" className="nav-link">
            {dict.nav.contact}
          </Link>
        </div>
        <div
          className="nav-actions"
          style={{ display: "flex", alignItems: "center", gap: 10 }}
        >
          <LanguageSwitcher variant="nav" />
          {isAuthenticated ? (
            <>
              <button
                className="nav-secondary-btn"
                onClick={() => navigate("/assistant")}
              >
                {dict.nav.dashboard}
              </button>
              <button
                className="nav-logout-btn"
                onClick={logout}
                title={dict.nav.logOut}
              >
                {dict.nav.logOut}
              </button>
            </>
          ) : (
            <>
              <button
                className="nav-secondary-btn"
                onClick={() => navigate("/login")}
              >
                {dict.nav.logIn}
              </button>
              <button
                className="nav-cta-pill"
                onClick={() => navigate("/signup")}
              >
                {dict.nav.getStarted}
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
              {dict.features.badge}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: smoothEase }}
            style={{ fontFamily: "var(--font-heading)" }}
            className="text-4xl sm:text-5xl lg:text-6xl font-normal uppercase tracking-[0.04em] text-[#1c1917] max-w-4xl mx-auto"
          >
            {dict.features.heroTitle}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: smoothEase }}
            className="mt-5 text-base sm:text-lg text-[#66615b] max-w-2xl mx-auto leading-relaxed"
          >
            {dict.features.heroSubtitle}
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
              {isAuthenticated ? dict.features.openWorkspace : dict.features.getStarted}
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-7 rounded-full border border-[#3c2a1e]/25 hover:border-[#3c2a1e] text-[#1c1917] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
            >
              {dict.features.requestDemo}
            </Link>
          </motion.div>
        </section>

        {/* Interactive Module Spotlight */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-16">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
            {modules.map((mod) => {
              const Icon = MODULE_ICONS[mod.id] ?? MessageSquareText;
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
                    ? `${dict.features.openPrefix} ${activeModule.label}`
                    : `${dict.features.tryPrefix} ${activeModule.label}`}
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
                      {activeModule.label} {dict.features.previewLabel}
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
              {dict.features.whyLabel}
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              {dict.features.whyTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {dict.features.capabilities.map((cap, idx) => {
              const Icon = CAPABILITY_ICONS[idx % CAPABILITY_ICONS.length];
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
                {dict.features.ctaBadge}
              </p>
              <h2
                style={{ fontFamily: "var(--font-heading)", color: "#faf7f2" }}
                className="text-2xl sm:text-3xl font-normal uppercase tracking-[0.04em]"
              >
                {dict.features.ctaTitle}
              </h2>
              <p className="text-sm text-[#faf7f2]/75 mt-2">
                {dict.features.ctaDesc}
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
                {isAuthenticated ? dict.features.goToDashboard : dict.features.createAccount}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center h-11 px-6 rounded-full border border-[#faf7f2]/30 hover:border-[#faf7f2] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
              >
                {dict.home.contactUs}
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
            {dict.nav.home}
          </Link>
          <Link to="/features" className="footer-link">
            {dict.nav.features}
          </Link>
          <Link to="/about" className="footer-link">
            {dict.nav.about}
          </Link>
          <Link to="/contact" className="footer-link">
            {dict.nav.contact}
          </Link>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. {dict.nav.rights}
        </span>
      </footer>
    </div>
  );
}
