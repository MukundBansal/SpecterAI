import { useState, useEffect, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, User, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";

interface AuthContextValue {
  login: (email: string, password: string) => Promise<unknown>;
  register: (
    email: string,
    password: string,
    name: string,
    workspaceName: string,
  ) => Promise<unknown>;
  loginWithGoogle: (workspaceName?: string) => Promise<unknown>;
  isAuthenticated: boolean;
  loading: boolean;
}

interface LoginProps {
  initialMode?: "login" | "register";
  className?: string;
}

export default function Login({ initialMode = "login", className }: LoginProps) {
  const { login, register, loginWithGoogle, isAuthenticated, loading: authLoading } =
    useAuth() as AuthContextValue;
  const { dict } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [workspace, setWorkspace] = useState("My Workspace");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    "/assistant";

  useEffect(() => {
    setMode(initialMode);
    setError("");
    setNotice("");
  }, [initialMode]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, redirectTo]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, name.trim(), workspace.trim() || "My Workspace");
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setError("");
    setNotice("");
    if (!isFirebaseConfigured) {
      setNotice(dict.auth.googleNotice);
      return;
    }
    setGoogleLoading(true);
    try {
      await loginWithGoogle(workspace.trim() || "My Workspace");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        return;
      }
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setError("");
    setNotice(dict.auth.forgotNotice);
  };

  const toggleMode = () => {
    const next = mode === "login" ? "register" : "login";
    setMode(next);
    setError("");
    setNotice("");
  };

  return (
    <div
      className={cn(
        "min-h-screen w-full flex bg-[#f5f1eb] text-[#1c1917]",
        className,
      )}
    >
      {/* Left visual panel */}
      <div className="hidden md:flex md:w-1/2 relative overflow-hidden bg-[#ebe3d5] border-r border-[#3c2a1e]/10">
        <img
          src="/hero-statue.jpg"
          alt="Lady Justice — SpecterAI Legal Intelligence"
          className="h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/65 via-transparent to-[#1c1917]/20" />

        <Link
          to="/"
          style={{ fontFamily: "var(--font-heading)" }}
          className="absolute top-8 left-10 text-2xl font-bold tracking-[0.04em] text-[#faf7f2] drop-shadow-sm hover:opacity-85 transition-opacity"
        >
          SpecterAI
        </Link>

        <div className="absolute bottom-10 left-10 right-10 text-[#faf7f2]">
          <p className="text-xs uppercase tracking-[0.14em] text-[#faf7f2]/80 mb-2">
            {dict.auth.leftLabel}
          </p>
          <p
            style={{ fontFamily: "var(--font-heading)" }}
            className="text-2xl lg:text-3xl leading-snug tracking-[0.02em]"
          >
            {dict.auth.leftHeadline}
          </p>
        </div>
      </div>

      {/* Right auth form panel */}
      <div className="w-full md:w-1/2 relative flex flex-col items-center justify-center px-6 py-12 bg-[#faf7f2]">
        <div className="absolute top-6 right-6">
          <LanguageSwitcher variant="nav" />
        </div>
        <div className="md:hidden mb-8">
          <Link
            to="/"
            style={{ fontFamily: "var(--font-heading)" }}
            className="text-2xl font-bold tracking-[0.04em] text-[#1c1917]"
          >
            SpecterAI
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:w-96 w-80 max-w-full flex flex-col items-center justify-center"
        >
          <h2
            style={{ fontFamily: "var(--font-heading)" }}
            className="text-4xl text-[#1c1917] font-normal tracking-[0.03em]"
          >
            {mode === "login" ? dict.auth.signIn : dict.auth.signUp}
          </h2>
          <p className="text-sm text-[#66615b] mt-2.5 text-center">
            {mode === "login" ? dict.auth.signInSub : dict.auth.signUpSub}
          </p>

          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={submitting || googleLoading}
            className="w-full mt-7 bg-[#ebe3d5]/65 hover:bg-[#ebe3d5] border border-[#3c2a1e]/15 flex items-center justify-center gap-2.5 h-12 rounded-full transition-colors cursor-pointer text-sm font-medium text-[#1c1917] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{googleLoading ? dict.auth.signingIn : dict.auth.continueGoogle}</span>
          </button>

          <div className="flex items-center gap-4 w-full my-5">
            <div className="w-full h-px bg-[#3c2a1e]/15" />
            <p className="text-nowrap text-xs text-[#66615b]">
              {mode === "login" ? dict.auth.orSignInEmail : dict.auth.orSignUpEmail}
            </p>
            <div className="w-full h-px bg-[#3c2a1e]/15" />
          </div>

          {error && (
            <div className="w-full mb-4 rounded-xl border border-[#c0392b]/25 bg-[#c0392b]/8 px-4 py-2.5 text-xs text-[#c0392b]">
              {error}
            </div>
          )}

          {notice && (
            <div className="w-full mb-4 rounded-xl border border-[#3c2a1e]/20 bg-[#ebe3d5]/60 px-4 py-2.5 text-xs text-[#3c2a1e]">
              {notice}{" "}
              <Link to="/contact" className="underline font-medium">
                {dict.auth.contactSupport}
              </Link>
            </div>
          )}

          {mode === "register" && (
            <>
              <div className="flex items-center mb-4 w-full bg-[#f5f1eb]/70 border border-[#3c2a1e]/20 focus-within:border-[#3c2a1e] h-12 rounded-full overflow-hidden pl-5 pr-4 gap-2.5 transition-colors">
                <User className="w-4 h-4 text-[#66615b] shrink-0" />
                <input
                  type="text"
                  placeholder={dict.auth.fullNamePh}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-transparent text-[#1c1917] placeholder-[#9a948c] outline-none text-sm w-full h-full"
                  required
                />
              </div>

              <div className="flex items-center mb-4 w-full bg-[#f5f1eb]/70 border border-[#3c2a1e]/20 focus-within:border-[#3c2a1e] h-12 rounded-full overflow-hidden pl-5 pr-4 gap-2.5 transition-colors">
                <Briefcase className="w-4 h-4 text-[#66615b] shrink-0" />
                <input
                  type="text"
                  placeholder={dict.auth.workspacePh}
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  className="bg-transparent text-[#1c1917] placeholder-[#9a948c] outline-none text-sm w-full h-full"
                />
              </div>
            </>
          )}

          <div className="flex items-center w-full bg-[#f5f1eb]/70 border border-[#3c2a1e]/20 focus-within:border-[#3c2a1e] h-12 rounded-full overflow-hidden pl-5 pr-4 gap-2.5 transition-colors">
            <Mail className="w-4 h-4 text-[#66615b] shrink-0" />
            <input
              type="email"
              placeholder={dict.auth.emailPh}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-transparent text-[#1c1917] placeholder-[#9a948c] outline-none text-sm w-full h-full"
              required
            />
          </div>

          <div className="flex items-center mt-4 w-full bg-[#f5f1eb]/70 border border-[#3c2a1e]/20 focus-within:border-[#3c2a1e] h-12 rounded-full overflow-hidden pl-5 pr-4 gap-2.5 transition-colors">
            <Lock className="w-4 h-4 text-[#66615b] shrink-0" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder={dict.auth.passwordPh}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              className="bg-transparent text-[#1c1917] placeholder-[#9a948c] outline-none text-sm w-full h-full"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="text-[#66615b] hover:text-[#1c1917] transition-colors cursor-pointer shrink-0"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {mode === "login" && (
            <div className="w-full flex items-center justify-between mt-6 text-[#66615b]">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  className="h-4 w-4 accent-[#3c2a1e] rounded cursor-pointer"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="text-sm">{dict.auth.rememberMe}</span>
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm underline hover:text-[#1c1917] transition-colors cursor-pointer bg-transparent border-0 p-0"
              >
                {dict.auth.forgotPassword}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-7 w-full h-11 rounded-full text-[#faf7f2] bg-[#3c2a1e] hover:bg-[#2a1c14] font-medium text-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting
              ? mode === "login"
                ? dict.auth.signingIn
                : dict.auth.creatingAccount
              : mode === "login"
              ? dict.auth.loginBtn
              : dict.auth.createAccountBtn}
          </button>

          <p className="text-[#66615b] text-sm mt-5">
            {mode === "login" ? `${dict.auth.noAccount} ` : `${dict.auth.hasAccount} `}
            <button
              type="button"
              onClick={toggleMode}
              className="text-[#3c2a1e] font-medium hover:underline cursor-pointer bg-transparent border-0 p-0"
            >
              {mode === "login" ? dict.auth.signUp : dict.auth.signIn}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
