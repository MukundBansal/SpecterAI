import { useCallback, useEffect, useRef, useState } from "react";
import { chatApi } from "../api/client";
import { useLanguage } from "../context/LanguageContext";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

let _nativeSpeechUnavailable = false;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (_nativeSpeechUnavailable || typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useSpeechToText(onTranscript: (text: string) => void) {
  const { lang, dict } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const modeRef = useRef<"native" | "recorder" | null>(null);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (modeRef.current === "native" && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
      modeRef.current = null;
      setIsListening(false);
      setInterimText("");
    } else if (modeRef.current === "recorder" && recorderRef.current) {
      try {
        if (recorderRef.current.state !== "inactive") {
          recorderRef.current.stop();
        }
      } catch {
        cleanupStream();
        setIsListening(false);
      }
      modeRef.current = null;
    } else {
      setIsListening(false);
      setInterimText("");
      cleanupStream();
    }
  }, [cleanupStream]);

  const startRecorderFallback = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(dict.speech.unsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeOptions = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      const supportedMime = mimeOptions.find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = supportedMime
        ? new MediaRecorder(stream, {
            mimeType: supportedMime,
            audioBitsPerSecond: 24000,
          })
        : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });

      recorderRef.current = recorder;
      modeRef.current = "recorder";

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        cleanupStream();
        setIsListening(false);
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        chunksRef.current = [];
        recorderRef.current = null;

        if (blob.size === 0) return;

        setIsTranscribing(true);
        try {
          const res = await chatApi.transcribe(blob, lang);
          const text = (res?.text || "").trim();
          if (text) {
            onTranscriptRef.current(text);
          } else {
            setError(dict.speech.noSpeech);
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : dict.speech.failed);
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start(250);
      setIsListening(true);
      setError(null);
    } catch {
      cleanupStream();
      setIsListening(false);
      setError(dict.speech.micDenied);
    }
  }, [cleanupStream, dict.speech, lang]);

  const startListening = useCallback(() => {
    setError(null);
    setInterimText("");

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      void startRecorderFallback();
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
      recognitionRef.current = recognition;
      modeRef.current = "native";

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interimTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || "";
          if (res.isFinal) {
            finalTranscript += text;
          } else {
            interimTranscript += text;
          }
        }
        setInterimText(interimTranscript.trim());
        if (finalTranscript.trim()) {
          onTranscriptRef.current(finalTranscript.trim());
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "audio-capture") {
          setError(dict.speech.micDenied);
          recognitionRef.current = null;
          modeRef.current = null;
          setIsListening(false);
          setInterimText("");
        } else if (
          event.error === "service-not-allowed" ||
          event.error === "network"
        ) {
          _nativeSpeechUnavailable = true;
          try {
            recognition.abort();
          } catch {
            // ignore
          }
          recognitionRef.current = null;
          modeRef.current = null;
          setInterimText("");
          void startRecorderFallback();
        } else if (event.error === "no-speech") {
          setError(dict.speech.noSpeech);
        }
      };

      recognition.onend = () => {
        if (modeRef.current === "native") {
          recognitionRef.current = null;
          modeRef.current = null;
          setIsListening(false);
          setInterimText("");
        }
      };

      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      modeRef.current = null;
      void startRecorderFallback();
    }
  }, [dict.speech.micDenied, dict.speech.noSpeech, lang, startRecorderFallback]);

  const toggleListening = useCallback(() => {
    if (isTranscribing) return;
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, isTranscribing, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupStream();
    };
  }, [cleanupStream]);

  const clearSpeechError = useCallback(() => setError(null), []);

  return {
    isListening,
    isTranscribing,
    interimText,
    speechError: error,
    clearSpeechError,
    toggleListening,
    stopListening,
  };
}
