import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import ContactWithGlobe from "@/components/ui/contact-with-globe";
import "./Home.css";

export default function Contact() {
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
    <div className="landing min-h-screen flex flex-col">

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
          <Link to="/about" className="nav-link">
            {dict.nav.about}
          </Link>
          <Link to="/contact" className="nav-link active">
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

      {/* ---- CONTACT CONTENT ---- */}
      <main className="flex-1 pt-16">
        <ContactWithGlobe />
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
