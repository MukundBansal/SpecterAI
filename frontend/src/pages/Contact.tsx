import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthModal from "../components/AuthModal";
import ContactWithGlobe from "@/components/ui/contact-with-globe";
import "./Home.css";

export default function Contact() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [navScrolled, setNavScrolled] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  useEffect(() => {
    window.scrollTo(0, 0);
    const onScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleOpenAuth = (mode = "login") => {
    setAuthMode(mode);
    setShowAuth(true);
  };

  const handleAuthSuccess = () => {
    setShowAuth(false);
    navigate("/assistant");
  };

  return (
    <div className="landing min-h-screen flex flex-col">
      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
          initialMode={authMode}
        />
      )}

      {/* ---- NAVBAR ---- */}
      <nav className={`landing-nav${navScrolled ? " scrolled" : ""}`}>
        <Link to="/" className="nav-logo">
          SpecterAI
        </Link>
        <div className="nav-links">
          <Link to="/" className="nav-link">
            Home
          </Link>
          <Link to="/#features" className="nav-link">
            Features
          </Link>
          <Link to="/#services" className="nav-link">
            About
          </Link>
          <Link to="/contact" className="nav-link active">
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
                onClick={() => handleOpenAuth("login")}
              >
                Log In
              </button>
              <button
                className="nav-cta-pill"
                onClick={() => handleOpenAuth("register")}
              >
                Get Started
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
            Home
          </Link>
          <Link to="/#features" className="footer-link">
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
