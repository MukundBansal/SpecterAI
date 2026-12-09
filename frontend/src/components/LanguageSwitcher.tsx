import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "../context/LanguageContext";

interface LanguageSwitcherProps {
  variant?: "nav" | "sidebar" | "inline";
  className?: string;
}

export default function LanguageSwitcher({
  variant = "nav",
  className,
}: LanguageSwitcherProps) {
  const { lang, setLang, dict } = useLanguage();

  if (variant === "sidebar") {
    return (
      <div
        role="group"
        aria-label={dict.lang.switchAria}
        className={cn(
          "flex items-center justify-between gap-2 px-1 py-1.5 rounded-lg",
          className,
        )}
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#999999]">
          <Languages className="w-3.5 h-3.5" />
          {dict.lang.label}
        </span>
        <div className="inline-flex rounded-full bg-white/8 p-0.5 border border-white/10">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={cn(
              "px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer",
              lang === "en"
                ? "bg-[#d4a96a] text-[#1a1a1a]"
                : "text-[#cccccc] hover:text-white",
            )}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={cn(
              "px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer",
              lang === "hi"
                ? "bg-[#d4a96a] text-[#1a1a1a]"
                : "text-[#cccccc] hover:text-white",
            )}
          >
            हिन्दी
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={dict.lang.switchAria}
      className={cn(
        "inline-flex items-center rounded-full border border-[#3c2a1e]/20 bg-[#faf7f2] p-0.5 shadow-xs",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={cn(
          "px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide transition-colors cursor-pointer",
          lang === "en"
            ? "bg-[#3c2a1e] text-[#faf7f2]"
            : "text-[#66615b] hover:text-[#1c1917]",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={cn(
          "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
          lang === "hi"
            ? "bg-[#3c2a1e] text-[#faf7f2]"
            : "text-[#66615b] hover:text-[#1c1917]",
        )}
      >
        हिन्दी
      </button>
    </div>
  );
}
