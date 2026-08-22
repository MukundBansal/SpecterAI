import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./Home.css";

/* ---- SVG Icons ---- */
const VaultIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M3 9h18" />
    <path d="M9 21V9" />
  </svg>
);

const KnowledgeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

const ContractIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const MODULES_GRID = [
  { title: "Workflows", desc: "Block-based execution engine for repeatable legal processes" },
  { title: "Shared Spaces", desc: "Collaborate with your team on cases and matters in real time" },
  { title: "Command Center", desc: "Analytics and operational oversight across your legal work" },
  { title: "Ecosystem", desc: "Drive import, Word/PDF export, and third-party integrations" },
];

export default function Home() {
  const [navScrolled, setNavScrolled] = useState(false);
  const revealRefs = useRef([]);

  /* Navbar scroll effect */
  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* IntersectionObserver for scroll reveals */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );

    revealRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const addRevealRef = (el) => {
    if (el && !revealRefs.current.includes(el)) {
      revealRefs.current.push(el);
    }
  };

  return (
    <div className="landing">
      {/* ================================================================
          NAVBAR — matching reference: logo, text links, round dark CTA
          ================================================================ */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">SpecterAI</Link>
        <div className="nav-links">
          <a href="#features" className="nav-link">Home</a>
          <a href="#services" className="nav-link">About Us</a>
          <a href="#modules" className="nav-link">Features</a>
          <a href="#contact" className="nav-link">Contact Us</a>
          <Link to="/assistant" className="nav-cta-circle">
            SIGN<br/>UP
          </Link>
        </div>
      </nav>

      {/* ================================================================
          HERO — Large headline left, terracotta circle + statue right
          Golden blob, "SPECTER" watermark
          ================================================================ */}
      <section className="hero">
        <div className="hero-watermark" aria-hidden="true">SPECTER</div>
        <div className="hero-blob-sand" aria-hidden="true" />

        <div className="hero-left">
          <h1>
            AI-Powered Legal
            Intelligence for
            Indian Startups
            &amp; MSMEs
          </h1>
          <Link to="/assistant" className="hero-cta">
            Explore Platform
            <span className="hero-cta-line" aria-hidden="true" />
          </Link>
          <p className="hero-small-text">
            We offer comprehensive AI-powered legal intelligence
            and compliance tools. We are one of the
            first platforms built specifically for Indian regulatory frameworks.
          </p>
        </div>

        <div className="hero-right">
          <div className="hero-circle-wrapper">
            <div className="hero-circle" />
            <img
              src="/hero-statue.jpg"
              alt="Lady Justice statue"
              className="hero-statue-img"
            />
          </div>
          <p className="hero-right-text">
            Our platform leverages over 60 years of combined legal
            knowledge, RAG-based research, and real-time regulatory
            updates to protect your business.
          </p>
        </div>
      </section>

      {/* ================================================================
          QUOTE BAND
          ================================================================ */}
      <section className="quote-band" ref={addRevealRef}>
        <h2 className="reveal" ref={addRevealRef}>
          The virtue of legal intelligence consists in<br />
          precision as regulated by knowledge
        </h2>
      </section>

      {/* ================================================================
          MODULE CARDS — 3 round icon cards like reference
          ================================================================ */}
      <section className="module-cards" id="features">
        <div className="module-card-item reveal" ref={addRevealRef}>
          <div className="module-icon-circle">
            <VaultIcon />
          </div>
          <h3>Vault</h3>
          <p>
            Secure document storage with
            intelligent auto-tagging. Upload,
            organize, and classify your legal
            documents instantly.
          </p>
        </div>
        <div className="module-card-item reveal reveal-delay-1" ref={addRevealRef}>
          <div className="module-icon-circle">
            <KnowledgeIcon />
          </div>
          <h3>Knowledge</h3>
          <p>
            RAG-powered research across
            Indian statute corpus. Get cited
            answers grounded in real statutes
            and case law.
          </p>
        </div>
        <div className="module-card-item reveal reveal-delay-2" ref={addRevealRef}>
          <div className="module-icon-circle">
            <ContractIcon />
          </div>
          <h3>Contract Intelligence</h3>
          <p>
            Playbooks and review tables for every
            agreement. Clause-by-clause analysis
            against your custom standards.
          </p>
        </div>
      </section>

      {/* ================================================================
          SERVICE SECTION — Terracotta circle + gavel left, features right
          Matches "We are Ready to Provide Best service" from reference
          ================================================================ */}
      <section className="service-section reveal" ref={addRevealRef} id="services">
        <div className="service-visual">
          <div className="service-circle-wrapper">
            <div className="service-circle" />
            <img
              src="/feature-gavel.jpg"
              alt="Legal gavel"
              className="service-img"
            />
          </div>
          <div className="service-blob-sand" aria-hidden="true" />
        </div>
        <div className="service-content">
          <span className="service-label">Why SpecterAI</span>
          <h2>
            Built to Provide the<br />
            Best Legal AI for<br />
            Your Business
          </h2>
          <div className="service-points">
            <div className="service-point">
              <div className="service-point-dot" />
              <div className="service-point-text">
                <h4>Intelligent Agents</h4>
                <p>Task chains built on an AI workflow engine for end-to-end legal research.</p>
              </div>
            </div>
            <div className="service-point">
              <div className="service-point-dot" />
              <div className="service-point-text">
                <h4>Comprehensive Knowledge</h4>
                <p>Every response grounded in real Indian statutes — no hallucination.</p>
              </div>
            </div>
            <div className="service-point">
              <div className="service-point-dot" />
              <div className="service-point-text">
                <h4>Always Available</h4>
                <p>24/7 platform access for compliance research and contract review.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          CTA SECTION — Statue in circle left, CTA text right
          Matches "If you are in trouble our lawyers can guide you"
          ================================================================ */}
      <section className="cta-section reveal" ref={addRevealRef} id="contact">
        <div className="cta-watermark" aria-hidden="true">LEGAL</div>
        <div className="cta-visual">
          <div className="cta-circle-wrapper">
            <div className="cta-circle" />
            <img
              src="/hero-statue.jpg"
              alt="Lady Justice"
              className="cta-statue-img"
            />
          </div>
        </div>
        <div className="cta-content">
          <h2>
            Navigate Complex<br />
            Legal Landscapes<br />
            with Confidence
          </h2>
          <p>
            SpecterAI's assistant is live — ask a real legal question and
            get answers grounded in Indian law. Our AI-powered platform
            provides instant, reliable legal intelligence that understands
            Indian regulatory frameworks.
          </p>
          <Link to="/assistant" className="cta-button">
            Try the Demo
            <span className="hero-cta-line" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ================================================================
          REMAINING MODULES GRID
          ================================================================ */}
      <section className="modules-grid-section" id="modules">
        <div className="modules-grid-header reveal" ref={addRevealRef}>
          <h2>The Complete Platform</h2>
          <p>Everything you need, built to work together.</p>
        </div>
        <div className="modules-grid">
          {MODULES_GRID.map((mod, i) => (
            <div
              key={mod.title}
              className={`module-grid-card reveal reveal-delay-${i + 1}`}
              ref={addRevealRef}
            >
              <h3>{mod.title}</h3>
              <p>{mod.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================
          FOOTER — matching reference footer layout
          ================================================================ */}
      <footer className="landing-footer">
        <span className="footer-logo">SpecterAI</span>
        <div className="footer-links">
          <a href="#features" className="footer-link">Features</a>
          <a href="#services" className="footer-link">Platform</a>
          <a href="#modules" className="footer-link">Company</a>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
