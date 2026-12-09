import { Mic, Square, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "../context/LanguageContext";

interface SpeechMicButtonProps {
  isListening: boolean;
  isTranscribing: boolean;
  onClick: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export default function SpeechMicButton({
  isListening,
  isTranscribing,
  onClick,
  disabled = false,
  size = "md",
  className,
}: SpeechMicButtonProps) {
  const { dict } = useLanguage();

  const label = isTranscribing
    ? dict.speech.transcribing
    : isListening
    ? dict.speech.stop
    : dict.speech.start;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isTranscribing}
      title={label}
      aria-label={label}
      aria-pressed={isListening}
      className={cn(
        "inline-flex items-center justify-center rounded-full border transition-all cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed",
        size === "sm" ? "h-7 w-7" : "h-8 w-8",
        isListening
          ? "bg-[#c0392b] border-[#c0392b] text-white shadow-[0_0_0_4px_rgba(192,57,43,0.18)] animate-pulse"
          : isTranscribing
          ? "bg-[#ebe3d5] border-[#3c2a1e]/25 text-[#3c2a1e]"
          : "bg-transparent border-[#3c2a1e]/20 text-[#66615b] hover:text-[#1c1917] hover:border-[#3c2a1e]/45 hover:bg-[#ebe3d5]/60",
        className,
      )}
    >
      {isTranscribing ? (
        <Loader2 className={cn("animate-spin", size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4")} />
      ) : isListening ? (
        <Square className={cn("fill-current", size === "sm" ? "w-2.5 h-2.5" : "w-3 h-3")} />
      ) : (
        <Mic className={size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} />
      )}
    </button>
  );
}
