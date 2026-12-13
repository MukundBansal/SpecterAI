import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "./Home.css";




export default function Home() {
  const { isAuthenticated, logout } = useAuth();
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [navScrolled, setNavScrolled] = useState(false);
  const revealRefs = useRef([]);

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
      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">SpecterAI</Link>
        <div className="nav-links">
          <a href="#hero" className="nav-link active">{dict.nav.home}</a>
          <Link to="/features" className="nav-link">{dict.nav.features}</Link>
          <Link to="/about" className="nav-link">{dict.nav.about}</Link>
          <Link to="/contact" className="nav-link">{dict.nav.contact}</Link>
        </div>
        <div className="nav-actions" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <LanguageSwitcher variant="nav" />
          {isAuthenticated ? (
            <>
              <button className="nav-secondary-btn" onClick={() => navigate("/assistant")}>
                {dict.nav.dashboard}
              </button>
              <button className="nav-logout-btn" onClick={logout} title={dict.nav.logOut}>
                {dict.nav.logOut}
              </button>
            </>
          ) : (
            <>
              <button className="nav-secondary-btn" onClick={() => navigate("/login")}>
                {dict.nav.logIn}
              </button>
              <button className="nav-cta-pill" onClick={() => navigate("/signup")}>
                {dict.nav.getStarted}
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ---- HERO ---- */}
      <section className="hero" id="hero">
        {/* Background watermark */}
        <div className="hero-watermark" aria-hidden="true">{dict.home.watermark}</div>

        {/* Centered heading */}
        <h1 className="hero-heading">
          {dict.home.heroTitle1}<br />
          {dict.home.heroTitle2}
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
            {dict.home.heroLeft1}<br />
            {dict.home.heroLeft2}
          </p>
        </div>

        {/* Right side content */}
        <p className="hero-right-text">
          {dict.home.heroRight}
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
          <h2>{dict.home.practiceTitle1}<br />{dict.home.practiceTitle2}</h2>
          <p>{dict.home.practiceSub}</p>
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
            <h3>{dict.home.bizTitle}</h3>
            <p>{dict.home.bizDesc}</p>
          </div>
          <div className="practice-card reveal reveal-delay-1" ref={addRevealRef}>
            <div className="practice-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v8m-4-4h8" />
              </svg>
            </div>
            <h3>{dict.home.crimTitle}</h3>
            <p>{dict.home.crimDesc}</p>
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
            <h3>{dict.home.famTitle}</h3>
            <p>{dict.home.famDesc}</p>
          </div>
        </div>
      </section>

      {/* ---- ATTORNEYS SECTION (light) ---- */}
      <section className="attorneys-section" id="services" ref={addRevealRef}>
        {/* Floating gavel accent */}
        <img src="/hammer2.png" alt="Gavel" className="attorneys-gavel" />

        <div className="attorneys-header reveal" ref={addRevealRef}>
          <h2>{dict.home.attorneysTitle1}<br />{dict.home.attorneysTitle2}</h2>
        </div>

        <div className="attorneys-inner reveal" ref={addRevealRef}>
          <div className="attorneys-text">
            <h4>{dict.home.attorneysSubTitle}</h4>
            <p>{dict.home.attorneysDesc}</p>
            <a href="#contact" className="attorneys-link">{dict.home.learnMore}</a>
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
              <span className="stat-label">{dict.home.statSolution}</span>
            </div>
            <div className="stat-badge stat-badge-mid">
              <span className="stat-circle">
                <span className="stat-number">98%</span>
              </span>
              <span className="stat-label">{dict.home.statSuccess}</span>
            </div>
            <div className="stat-badge stat-badge-bottom">
              <span className="stat-circle">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c0392b" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
              </span>
              <span className="stat-number-small">550+</span>
              <span className="stat-label">{dict.home.statDone}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- BENEFITS SECTION ---- */}
      <section className="benefits-section" ref={addRevealRef}>
        <div className="benefits-inner reveal" ref={addRevealRef}>
          <div className="benefits-left">
            <h2>{dict.home.benefitsTitle1}<br />{dict.home.benefitsTitle2}<br />{dict.home.benefitsTitle3}</h2>
            <p>{dict.home.benefitsDesc}</p>
            <Link to="/assistant" className="benefits-btn">{dict.nav.getStarted}</Link>
          </div>

          <div className="benefits-center">
            <div className="benefits-img-frame">
              <img src="/attorney2.png" alt="Attorney at work" className="benefits-img" />
              <img src="/hammer.png" alt="Gavel" className="benefits-gavel-overlay" />
            </div>
          </div>

          <div className="benefits-right">
            <div className="benefit-item">
              <h4>{dict.home.benefit1Title}</h4>
              <p>{dict.home.benefit1Desc}</p>
            </div>
            <div className="benefit-item">
              <h4>{dict.home.benefit2Title}</h4>
              <p>{dict.home.benefit2Desc}</p>
            </div>
            <div className="benefit-item">
              <h4>{dict.home.benefit3Title}</h4>
              <p>{dict.home.benefit3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---- CONTACT CTA ---- */}
      <section className="contact-cta" id="contact" ref={addRevealRef}>
        <div className="contact-cta-inner reveal" ref={addRevealRef}>
          <h2>{dict.home.ctaTitle}</h2>
          <div className="contact-row">
            <Link to="/contact" className="contact-pill">
              <svg className="contact-pill-bg" viewBox="0 0 140 44" preserveAspectRatio="none">
                <path d="M 0 0 L 140 0 L 132 22 L 140 44 L 0 44 L 8 22 Z" fill="transparent" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.4" />
              </svg>
              <span>{dict.home.contactUs}</span>
            </Link>
            <span className="contact-arrow" aria-hidden="true">
              <svg width="140" height="12" viewBox="0 0 140 12" fill="none">
                <path d="M0 6H138M138 6L133 1M138 6L133 11" stroke="currentColor" strokeWidth="0.8" />
              </svg>
            </span>
            <span className="contact-talk">{dict.home.letsTalk}</span>
          </div>
          <a href="mailto:mukund8605.beaift24@chitkara.edu.in" className="contact-email">mukund8605.beaift24@chitkara.edu.in</a>
        </div>
      </section>

      {/* ---- FOOTER ---- */}
      <footer className="landing-footer">
        <span className="footer-logo">SpecterAI</span>
        <div className="footer-links">
          <a href="#hero" className="footer-link">{dict.nav.home}</a>
          <Link to="/features" className="footer-link">{dict.nav.features}</Link>
          <Link to="/about" className="footer-link">{dict.nav.about}</Link>
          <Link to="/contact" className="footer-link">{dict.nav.contact}</Link>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} SpecterAI. {dict.nav.rights}
        </span>
      </footer>
    </div>
  );
}
