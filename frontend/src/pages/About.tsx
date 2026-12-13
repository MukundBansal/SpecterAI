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
  Mail,
  Scale,
  Shield,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "./Home.css";

const smoothEase = [0.25, 0.1, 0.25, 1] as const;

const PRINCIPLE_ICONS = [BookMarked, Lock, Scale];
const FRAMEWORK_ICONS = [Building2, FileCheck2, Shield, Landmark];

export default function About() {
  const { isAuthenticated, logout } = useAuth();
  const { dict } = useLanguage();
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
            {dict.nav.home}
          </Link>
          <Link to="/features" className="nav-link">
            {dict.nav.features}
          </Link>
          <Link to="/about" className="nav-link active">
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
                  {dict.about.badge}
                </span>
              </div>

              <h1
                style={{ fontFamily: "var(--font-heading)" }}
                className="text-4xl sm:text-5xl lg:text-[54px] font-normal uppercase tracking-[0.04em] leading-[1.08] text-[#1c1917]"
              >
                {dict.about.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#66615b] leading-relaxed max-w-xl">
                {dict.about.heroP1}
              </p>

              <p className="text-sm sm:text-base text-[#66615b] leading-relaxed max-w-xl">
                {dict.about.heroP2}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#3c2a1e] hover:bg-[#2a1c14] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                >
                  {dict.about.exploreFeatures}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center h-11 px-7 rounded-full border border-[#3c2a1e]/25 hover:border-[#3c2a1e] text-[#1c1917] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                >
                  {dict.about.talkToTeam}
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
                      {dict.about.cardBadge}
                    </p>
                    <p className="text-sm font-medium text-[#1c1917] mt-0.5">
                      {dict.about.cardText}
                    </p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#3c2a1e] shrink-0" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Metrics strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-14">
            {dict.about.metrics.map((item) => (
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
              {dict.about.principlesLabel}
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              {dict.about.principlesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {dict.about.principles.map((item, idx) => {
              const Icon = PRINCIPLE_ICONS[idx % PRINCIPLE_ICONS.length];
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
                  {dict.about.domainLabel}
                </p>
                <h2
                  style={{ fontFamily: "var(--font-heading)" }}
                  className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
                >
                  {dict.about.domainTitle}
                </h2>
              </div>
              <p className="text-sm text-[#66615b] max-w-md">
                {dict.about.domainSub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {dict.about.frameworks.map((fw, idx) => {
                const Icon = FRAMEWORK_ICONS[idx % FRAMEWORK_ICONS.length];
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
              {dict.about.howLabel}
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              {dict.about.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {dict.about.steps.map((item) => (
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

        {/* Team */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs uppercase tracking-[0.14em] text-[#3c2a1e] font-semibold mb-2">
              {dict.about.teamLabel}
            </p>
            <h2
              style={{ fontFamily: "var(--font-heading)" }}
              className="text-3xl sm:text-4xl font-normal uppercase tracking-[0.04em] text-[#1c1917]"
            >
              {dict.about.teamTitle}
            </h2>
            <p className="text-sm text-[#66615b] mt-3">
              {dict.about.teamSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {dict.about.team.map((member, idx) => (
              <motion.div
                key={member.email}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  delay: idx * 0.08,
                  ease: smoothEase,
                }}
                className="rounded-2xl border border-[#3c2a1e]/12 bg-[#faf7f2] p-6 flex flex-col gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-[#ebe3d5] border border-[#3c2a1e]/15 flex items-center justify-center text-[#3c2a1e] text-lg font-medium"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {member.initials}
                </div>
                <div>
                  <p className="text-lg font-semibold text-[#1c1917]">
                    {member.name}
                  </p>
                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex items-center gap-1.5 text-xs text-[#66615b] hover:text-[#3c2a1e] transition-colors mt-1.5 break-all"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0 text-[#3c2a1e]" />
                    <span>{member.email}</span>
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 mt-20">
          <div className="rounded-3xl bg-[#3c2a1e] text-[#faf7f2] px-6 py-12 sm:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs uppercase tracking-[0.14em] text-[#d4a96a] font-semibold mb-2">
                {dict.about.ctaBadge}
              </p>
              <h2
                style={{ fontFamily: "var(--font-heading)", color: "#faf7f2" }}
                className="text-2xl sm:text-3xl font-normal uppercase tracking-[0.04em]"
              >
                {dict.about.ctaTitle}
              </h2>
              <p className="text-sm text-[#faf7f2]/75 mt-2">
                {dict.about.ctaDesc}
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
                {isAuthenticated ? dict.about.openDashboard : dict.about.createWorkspace}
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
