import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@google/model-viewer";
import "./Home.css";

/* ---- SVG Icons for module cards ---- */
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
  const [heroOrbit, setHeroOrbit] = useState("0deg 75deg auto");
  const [ctaOrbit, setCtaOrbit] = useState("0deg 75deg auto");
  const revealRefs = useRef([]);

  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) - 0.5;
      const y = (e.clientY / window.innerHeight) - 0.5;
      
      // Calculate rotation angles
      const theta = x * 120; // -60 to +60 degrees
      const phi = 75 + (y * 40); // 55 to 95 degrees
      
      const orbitStr = `${theta}deg ${phi}deg auto`;
      setHeroOrbit(orbitStr);
      setCtaOrbit(orbitStr);
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    return () => window.removeEventListener("mousemove", handleGlobalMouseMove);
  }, []);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">Specter_AI</Link>
        <div className="nav-links">
          <a href="#hero" className="nav-link active">Home</a>
          <a href="#services" className="nav-link">About Us</a>
          <a href="#features" className="nav-link">Features</a>
          <a href="#contact" className="nav-link">Contact Us</a>
          <Link to="/assistant" className="nav-cta-circle">
            SIGN<br />UP
          </Link>
        </div>
      </nav>

      {/* ---- HERO ---- */}
      <section className="hero" id="hero">
        {/* Background elements */}
        <div className="hero-watermark" aria-hidden="true">LAWYER</div>
        <div className="hero-terra-circle" aria-hidden="true" />
        <div className="hero-blob-sand" aria-hidden="true" />

        {/* Statue 3D model — overlapping the circle */}
        <model-viewer
          src="/lady_justice.glb"
          alt="Lady Justice 3D statue"
          className="hero-statue"
          camera-orbit={heroOrbit}
          interaction-prompt="none"
          shadow-intensity="1"
          exposure="1.2"
        ></model-viewer>

        {/* Small gavel accent — bottom right */}
        <img
          src="/feature-gavel.jpg"
          alt="Gavel"
          className="hero-gavel"
        />

        {/* Left column */}
        <div className="hero-left">
          <h1>
            We Specialise<br />
            In All Aspects<br />
            Of Law
          </h1>

          <Link to="/assistant" className="hero-cta-row">
            <span className="hero-cta-pill">Hire</span>
            <span className="hero-cta-expert">Expert</span>
            <span className="hero-cta-dash" aria-hidden="true" />
          </Link>

          <p className="hero-small-text">
            We offer flexible AI-powered legal intelligence
            and compliance tools. We are one of the
            first platforms built for Indian regulatory frameworks.
          </p>
        </div>

        {/* Right text block */}
        <p className="hero-right-text">
          Our platform leverages over 60 years of combined legal
          knowledge. We have powered compliance research for
          over 10,000 legal queries.
        </p>
      </section>

      {/* ---- QUOTE BAND ---- */}
      <section className="quote-band" ref={addRevealRef}>
        <h2 className="reveal" ref={addRevealRef}>
          The virtue of justice consists in<br />
          moderation as regulated by wisdom
        </h2>
      </section>

      {/* ---- MODULE CARDS ---- */}
      <section className="module-cards" id="features">
        <div className="module-card-item reveal" ref={addRevealRef}>
          <div className="module-icon-circle"><VaultIcon /></div>
          <h3>Vault</h3>
          <p>Secure document storage with intelligent auto-tagging for all your legal documents.</p>
        </div>
        <div className="module-card-item reveal reveal-delay-1" ref={addRevealRef}>
          <div className="module-icon-circle"><KnowledgeIcon /></div>
          <h3>Knowledge</h3>
          <p>RAG-powered research across Indian statute corpus with cited, grounded answers.</p>
        </div>
        <div className="module-card-item reveal reveal-delay-2" ref={addRevealRef}>
          <div className="module-icon-circle"><ContractIcon /></div>
          <h3>Contract Intelligence</h3>
          <p>Playbooks and review tables for clause-by-clause contract analysis.</p>
        </div>
      </section>

      {/* ---- SERVICE SECTION ---- */}
      <section className="service-section reveal" ref={addRevealRef} id="services">
        <div className="service-visual">
          <div className="service-circle-wrapper">
            <div className="service-circle" />
            <img src="/feature-gavel.jpg" alt="Legal gavel" className="service-img" />
          </div>
          <div className="service-blob-sand" aria-hidden="true" />
        </div>
        <div className="service-content">
          <span className="service-label">Why SpecterAI</span>
          <h2>
            We are Ready to<br />
            Provide Best Legal AI<br />
            for Your Business
          </h2>
          <div className="service-points">
            <div className="service-point">
              <div className="service-point-dot" />
              <div className="service-point-text">
                <h4>Intelligent Agents</h4>
                <p>Multi-step legal research tasks executed end-to-end by AI.</p>
              </div>
            </div>
            <div className="service-point">
              <div className="service-point-dot" />
              <div className="service-point-text">
                <h4>Grounded Knowledge</h4>
                <p>Every response traceable to real Indian statutes — no hallucination.</p>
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

      {/* ---- CTA SECTION ---- */}
      <section className="cta-section reveal" ref={addRevealRef} id="contact">
        <div className="cta-watermark" aria-hidden="true">LAWYER</div>
        <div className="cta-visual">
          <div className="cta-circle-wrapper">
            <div className="cta-circle" />
            <model-viewer 
              src="/lady_justice.glb" 
              alt="Lady Justice 3D" 
              className="cta-statue-img" 
              camera-orbit={ctaOrbit}
              interaction-prompt="none" 
              shadow-intensity="1" 
              exposure="1.2"
            ></model-viewer>
          </div>
        </div>
        <div className="cta-content">
          <h2>
            If You Need Legal<br />
            Intelligence Our<br />
            Platform Can Guide You
          </h2>
          <p>
            SpecterAI's assistant is live — ask a real legal question and
            get answers grounded in Indian law. Our AI understands
            Indian regulatory frameworks and delivers instant, reliable results.
          </p>
          <Link to="/assistant" className="cta-button">
            <span className="cta-button-pill">Try the Demo</span>
            <span className="cta-button-dash" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ---- MODULES GRID ---- */}
      <section className="modules-grid-section" id="modules">
        <div className="modules-grid-header reveal" ref={addRevealRef}>
          <h2>The Complete Platform</h2>
          <p>Everything you need, built to work together.</p>
        </div>
        <div className="modules-grid">
          {MODULES_GRID.map((mod, i) => (
            <div key={mod.title} className={`module-grid-card reveal reveal-delay-${i + 1}`} ref={addRevealRef}>
              <h3>{mod.title}</h3>
              <p>{mod.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---- FOOTER ---- */}
      <footer className="landing-footer">
        <span className="footer-logo">Specter_AI</span>
        <div className="footer-links">
          <a href="#features" className="footer-link">Features</a>
          <a href="#services" className="footer-link">Platform</a>
          <a href="#modules" className="footer-link">Company</a>
          <a href="#contact" className="footer-link">Contact</a>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
