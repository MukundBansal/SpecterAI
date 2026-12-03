import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthModal from "../components/AuthModal";
import "./Home.css";




export default function Home() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [navScrolled, setNavScrolled] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const revealRefs = useRef([]);

  const handleOpenAuth = (mode = "login") => {
    setAuthMode(mode);
    setShowAuth(true);
  };

  const handleAuthClose = () => {
    setShowAuth(false);
  };

  const handleAuthSuccess = () => {
    setShowAuth(false);
    navigate("/assistant");
  };

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [location.hash]);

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
      {showAuth && <AuthModal onClose={handleAuthClose} onSuccess={handleAuthSuccess} initialMode={authMode} />}
      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">SpecterAI</Link>
        <div className="nav-links">
          <a href="#hero" className="nav-link active">Home</a>
          <a href="#features" className="nav-link">Features</a>
          <a href="#services" className="nav-link">About</a>
          <Link to="/contact" className="nav-link">Contact</Link>
        </div>
        <div className="nav-actions" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {isAuthenticated ? (
            <>
              <button className="nav-secondary-btn" onClick={() => navigate("/assistant")}>
                Dashboard ↗
              </button>
              <button className="nav-logout-btn" onClick={logout} title="Sign out">
                Log Out
              </button>
            </>
          ) : (
            <>
              <button className="nav-secondary-btn" onClick={() => handleOpenAuth("login")}>
                Log In
              </button>
              <button className="nav-cta-pill" onClick={() => handleOpenAuth("register")}>
                Get Started
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ---- HERO ---- */}
      <section className="hero" id="hero">
        {/* Background watermark */}
        <div className="hero-watermark" aria-hidden="true">LAWYER</div>

        {/* Centered heading */}
        <h1 className="hero-heading">
          High Quality Legal<br />
          Intelligence
        </h1>

        {/* Center stage — statue */}
        <div className="hero-stage">
          <img
            src="/lady_justice.png"
            alt="Lady Justice statue"
            className="hero-statue"
          />
        </div>

        {/* Left side content */}
        <div className="hero-left">
          <p className="hero-small-text">
            Specialist AI-powered Legal<br />
            Intelligence and Compliance Tools.
          </p>
        </div>

        {/* Right side content */}
        <p className="hero-right-text">
          Our platform leverages over 60 years of combined legal
          knowledge. We have powered compliance research for
          over 10,000 legal queries.
        </p>

        {/* Gavel accent — bottom left */}
        <img
          src="/hammer.png"
          alt="Gavel"
          className="hero-gavel"
        />

        {/* Circular "best lawyer for you" spinning badge */}
        <div className="hero-badge">
          <svg className="hero-badge-circle" viewBox="0 0 110 110">
            <defs>
              <path
                id="circlePath"
                d="M 55,55 m -42,0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
              />
            </defs>
            <text>
              <textPath href="#circlePath" startOffset="0%">
                best lawyer for you»»»»»»»»
              </textPath>
            </text>
          </svg>
          <div className="hero-badge-play" />
        </div>
      </section>

      {/* ---- PRACTICE AREAS ---- */}
      <section className="practice-section" id="features" ref={addRevealRef}>
        <div className="practice-header reveal" ref={addRevealRef}>
          <h2>The Area Where We<br />Practise Law</h2>
          <p>
            We offer a wide range of services to our customers and we
            go the extra length to make sure justice is served.
          </p>
        </div>
        <div className="practice-cards">
          <div className="practice-card reveal" ref={addRevealRef}>
            <div className="practice-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v2m0 0l-7 7h14l-7-7z" />
                <rect x="4" y="12" width="16" height="8" rx="1" />
                <line x1="12" y1="12" x2="12" y2="20" />
              </svg>
            </div>
            <h3>Business Law</h3>
            <p>There are various forms of legal business entities ranging from the sole trader.</p>
          </div>
          <div className="practice-card reveal reveal-delay-1" ref={addRevealRef}>
            <div className="practice-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v8m-4-4h8" />
              </svg>
            </div>
            <h3>Criminal Law</h3>
            <p>Criminal law is the body of law that relates to crime. Conduct perceived as threatening, harmful.</p>
          </div>
          <div className="practice-card reveal reveal-delay-2" ref={addRevealRef}>
            <div className="practice-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <h3>Family Law</h3>
            <p>Family law is a legal practice area that focuses on issues involving family relationships.</p>
          </div>
        </div>
      </section>

      {/* ---- ATTORNEYS SECTION (light) ---- */}
      <section className="attorneys-section" id="services" ref={addRevealRef}>
        {/* Floating gavel accent */}
        <img src="/hammer2.png" alt="Gavel" className="attorneys-gavel" />

        <div className="attorneys-header reveal" ref={addRevealRef}>
          <h2>Meet Your Always-On<br />AI Legal Assistant</h2>
        </div>

        <div className="attorneys-inner reveal" ref={addRevealRef}>
          <div className="attorneys-text">
            <h4>Legal Expert on Demand</h4>
            <p>
              Get instant, reliable legal guidance 24/7. Our AI assistant
              has been trained on the most comprehensive legal database,
              providing you with accurate insights for every scenario.
            </p>
            <a href="#contact" className="attorneys-link">Learn More</a>
          </div>

          <div className="attorneys-visual">
            <div className="attorneys-photo-wrapper">
              <img src="/attorney.png" alt="Lead Attorney" className="attorneys-photo" />
            </div>
            {/* Stat badges */}
            <div className="stat-badge stat-badge-top">
              <span className="stat-circle">
                <span className="stat-number">90%</span>
              </span>
              <span className="stat-label">Legal Solution</span>
            </div>
            <div className="stat-badge stat-badge-mid">
              <span className="stat-circle">
                <span className="stat-number">98%</span>
              </span>
              <span className="stat-label">Project Success</span>
            </div>
            <div className="stat-badge stat-badge-bottom">
              <span className="stat-circle">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c0392b" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
              </span>
              <span className="stat-number-small">550+</span>
              <span className="stat-label">Project Done</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- BENEFITS SECTION ---- */}
      <section className="benefits-section" ref={addRevealRef}>
        <div className="benefits-inner reveal" ref={addRevealRef}>
          <div className="benefits-left">
            <h2>What Benefits<br />Will You Get<br />From Us?</h2>
            <p>
              We provide high quality law service for you with best integrated people.
            </p>
            <Link to="/assistant" className="benefits-btn">Get Started</Link>
          </div>

          <div className="benefits-center">
            <div className="benefits-img-frame">
              <img src="/attorney2.png" alt="Attorney at work" className="benefits-img" />
              <img src="/hammer.png" alt="Gavel" className="benefits-gavel-overlay" />
            </div>
          </div>

          <div className="benefits-right">
            <div className="benefit-item">
              <h4>Legal representation</h4>
              <p>This can include criminal defence, civil litigation, and various legal negotiations.</p>
            </div>
            <div className="benefit-item">
              <h4>Allegations</h4>
              <p>You have a right to know every detail of the allegations.</p>
            </div>
            <div className="benefit-item">
              <h4>Support</h4>
              <p>Our team is available 24/7 to provide help and guidance.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---- CONTACT CTA ---- */}
      <section className="contact-cta" id="contact" ref={addRevealRef}>
        <div className="contact-cta-inner reveal" ref={addRevealRef}>
          <h2>Need Legal Assistance?</h2>
          <div className="contact-row">
            <Link to="/contact" className="contact-pill">
              <svg className="contact-pill-bg" viewBox="0 0 140 44" preserveAspectRatio="none">
                <path d="M 0 0 L 140 0 L 132 22 L 140 44 L 0 44 L 8 22 Z" fill="transparent" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.4" />
              </svg>
              <span>Contact Us</span>
            </Link>
            <span className="contact-arrow" aria-hidden="true">
              <svg width="140" height="12" viewBox="0 0 140 12" fill="none">
                <path d="M0 6H138M138 6L133 1M138 6L133 11" stroke="currentColor" strokeWidth="0.8" />
              </svg>
            </span>
            <span className="contact-talk">Let's Talk</span>
          </div>
          <a href="mailto:hello@specterai.co" className="contact-email">hello@specterai.co</a>
        </div>
      </section>

      {/* ---- FOOTER ---- */}
      <footer className="landing-footer">
        <span className="footer-logo">SpecterAI</span>
        <div className="footer-links">
          <a href="#hero" className="footer-link">Home</a>
          <a href="#features" className="footer-link">Features</a>
          <a href="#services" className="footer-link">About</a>
          <Link to="/contact" className="footer-link">Contact</Link>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
