import React, { useState, useRef, useEffect } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Square,
  Play,
  Settings as SettingsIcon,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { ChatMessage } from "../types";
import { safeFetchJson } from "../utils/api";

export const VoiceChat: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("yt_ai_voice_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [
      {
        id: "voice-welcome",
        role: "model",
        text: "Salom! Men YOUTUBE AI ovozli yordamchingizman. Mikrofon tugmasini bosing va YouTube kanalingiz, video g‘oyalar yoki SEO haqida o‘zbekcha gapiring.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ];
  });

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Auto TTS setting
  const [autoTts, setAutoTts] = useState<boolean>(() => {
    return localStorage.getItem("yt_ai_auto_tts") !== "false"; // Default true for Voice mode
  });

  // Browser voices
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(() => {
    return localStorage.getItem("yt_ai_selected_voice") || "";
  });
  const [hasUzbekVoice, setHasUzbekVoice] = useState<boolean>(false);

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const available = window.speechSynthesis.getVoices();
        setVoices(available);
        const uz = available.some((v) => v.lang.startsWith("uz"));
        setHasUzbekVoice(uz);
        if (!selectedVoiceURI && available.length > 0) {
          const uzVoice = available.find((v) => v.lang.startsWith("uz")) || available[0];
          setSelectedVoiceURI(uzVoice.voiceURI);
        }
      }
    };

    loadVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedVoiceURI]);

  // Save history
  useEffect(() => {
    localStorage.setItem("yt_ai_voice_history", JSON.stringify(messages));
  }, [messages]);

  // Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, transcript]);

  // Text-to-Speech
  const speakText = (id: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text
      .replace(/[#*`_~[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (selectedVoiceURI) {
      const match = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (match) utterance.voice = match;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setSpeakingId(id);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    window.speechSynthesis.speak(utterance);
  };

  const stopAllAudio = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
  };

  // Toggle Auto-TTS
  const handleToggleAutoTts = (val: boolean) => {
    setAutoTts(val);
    localStorage.setItem("yt_ai_auto_tts", val ? "true" : "false");
  };

  // Toggle Voice selection
  const handleVoiceChange = (uri: string) => {
    setSelectedVoiceURI(uri);
    localStorage.setItem("yt_ai_selected_voice", uri);
  };

  // Start / Stop Microphone
  const toggleRecording = () => {
    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    stopAllAudio();
    setErrorMessage(null);
    setTranscript("");

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage("Brauzeringiz ovozli kiritishni (Speech-to-Text) qo‘llab-quvvatlamaydi.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = "uz-UZ";
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let currentText = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentText += event.results[i][0].transcript;
        }
        setTranscript(currentText);
      };

      recognition.onerror = (event: any) => {
        console.error("Voice recognition error:", event.error);
        if (event.error === "not-allowed") {
          setErrorMessage("Mikrofondan foydalanishga ruxsat berilmadi. Sozlamalardan mikrofonni yoqing.");
        } else {
          setErrorMessage("Ovozni tanishda xatolik. Qaytadan gapirib ko‘ring.");
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
        // If transcript exists, send automatically
        if (transcript.trim()) {
          sendVoiceQuery(transcript.trim());
        }
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setErrorMessage("Mikrofonni ishga tushirishda xatolik yuz berdi.");
      setIsRecording(false);
    }
  };

  const sendVoiceQuery = async (queryText: string) => {
    if (!queryText.trim() || loading) return;

    setErrorMessage(null);
    stopAllAudio();

    const userMessage: ChatMessage = {
      id: "voice-user-" + Date.now(),
      role: "user",
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updated = [...messages, userMessage];
    setMessages(updated);
    setTranscript("");
    setLoading(true);

    try {
      const response = await safeFetchJson<any>("/api/voice", {
        method: "POST",
        body: JSON.stringify({
          audioTranscript: queryText,
          history: updated.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = response.data || {};

      if (!response.ok) {
        if (data.isLimit || response.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || response.status === 503) {
          setErrorMessage("Google AI hozir juda band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "Google AI bilan aloqada xatolik.");
        }
        return;
      }

      const botText = data.reply || "Javob hosil qilib bo‘lmadi.";
      const botId = "voice-bot-" + Date.now();
      const botMessage: ChatMessage = {
        id: botId,
        role: "model",
        text: botText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMessage]);

      // If Auto-TTS is ON, speak the answer
      if (autoTts) {
        setTimeout(() => {
          speakText(botId, botText);
        }, 300);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Google AI hozir juda band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
      setIsRetrying(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Ovozli muloqot tarixini tozalashni xohlaysizmi?")) {
      stopAllAudio();
      setMessages([
        {
          id: "voice-welcome-clean",
          role: "model",
          text: "Ovozli muloqot yangilandi! Mikrofonni bosing va istalgan savolingizni bering.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setErrorMessage(null);
    }
  };

  const handleRetryLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) {
      sendVoiceQuery(lastUser.text);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Top Banner & TTS Controls */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            <h2 className="text-base font-bold text-white tracking-tight">
              OVOZLI AI SUHBAT — O‘ZBEKCHA
            </h2>
            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
              BEPUL TIER
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Mikrofon orqali o‘zbek tilida gapiring va jonli audio maslahat oling
          </p>
        </div>

        {/* TTS Toggle & Clear */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs">
            <Volume2 className="w-3.5 h-3.5 text-red-400" />
            <span className="text-zinc-300 font-medium">Auto TTS:</span>
            <button
              onClick={() => handleToggleAutoTts(!autoTts)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                autoTts ? "bg-red-600 text-white" : "bg-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {autoTts ? "ON" : "OFF"}
            </button>
          </div>

          <button
            onClick={handleClearHistory}
            className="p-2 text-zinc-400 hover:text-red-400 hover:bg-zinc-900 border border-zinc-800 rounded text-xs transition-colors cursor-pointer"
            title="Tarixni tozalash"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Voice Warning if no native Uzbek TTS engine */}
      {!hasUzbekVoice && (
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-md p-3 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Ovoz haqida ma’lumot:</p>
            <p className="text-zinc-400 text-[11px]">
              Qurilmangizda o‘rnatilgan tizim ovozi ishlatilmoqda. Agar ovoz talaffuzida farq bo‘lsa, sozlamalar orqali boshqa ovozni tanlashingiz yoki javobni ekranda o‘qishingiz mumkin.
            </p>
          </div>
        </div>
      )}

      {/* Main Microphone Interaction Stage */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-6 sm:p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
        {/* Glowing aura when recording */}
        {isRecording && (
          <div className="absolute inset-0 bg-red-600/10 animate-pulse pointer-events-none"></div>
        )}

        {/* Large Central Microphone Button */}
        <div className="relative mb-5">
          {isRecording && (
            <div className="absolute -inset-4 bg-red-500/20 rounded-full animate-ping"></div>
          )}
          <button
            id="voice-main-mic-btn"
            onClick={toggleRecording}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xl relative z-10 ${
              isRecording
                ? "bg-red-600 text-white shadow-red-600/50 scale-105"
                : "bg-zinc-900 hover:bg-zinc-800 text-red-500 border-2 border-red-500/30 hover:border-red-500 hover:scale-105"
            }`}
          >
            {isRecording ? (
              <MicOff className="w-10 h-10 animate-pulse" />
            ) : (
              <Mic className="w-10 h-10" />
            )}
          </button>
        </div>

        {/* Status Text */}
        <div className="space-y-1 z-10">
          <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
            {isRecording
              ? "🎤 SIZNI TINGLAYAPMAN... GAPIRING"
              : loading
              ? "⚡ YOUTUBE AI JAVOB BERMOQDA..."
              : speakingId
              ? "🔊 JAVOB OVOZDA O‘QILMOQDA..."
              : "MIKROFONNI BOSING VA SAVOLINGIZNI BERING"}
          </h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            {isRecording
              ? "Gapirib bo‘lgach, tugmani qayta bosing yoki bir lahza kuting — AI darhol tahlil qiladi."
              : "Misol: «Mening YouTube Shorts videolarim qanday qilib million ko‘rish to‘plashi mumkin?»"}
          </p>
        </div>

        {/* Live Audio Transcript Preview */}
        {transcript && (
          <div className="mt-4 p-3 bg-zinc-900/80 border border-zinc-700 rounded-lg max-w-lg w-full text-xs text-white animate-fade-in font-mono">
            <span className="text-zinc-400 block text-[10px] uppercase font-bold mb-1">
              Ovoz matnga aylantirilmoqda:
            </span>
            "{transcript}"
          </div>
        )}

        {/* Voice selector inside stage */}
        <div className="mt-6 pt-4 border-t border-zinc-800/80 flex items-center gap-2 text-xs text-zinc-400 max-w-md w-full justify-center">
          <span className="text-[11px] shrink-0">Ovoz:</span>
          <select
            value={selectedVoiceURI}
            onChange={(e) => handleVoiceChange(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-[11px] text-zinc-300 focus:outline-none focus:border-red-500 max-w-xs truncate"
          >
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
            {voices.length === 0 && <option value="">Tizim ovozlari...</option>}
          </select>
        </div>
      </div>

      {/* Error Notice with Retry */}
      {errorMessage && (
        <div className="p-4 rounded-lg bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={handleRetryLast}
            className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>QAYTA URINISH</span>
          </button>
        </div>
      )}

      {/* Conversation History Stream */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">
            Ovozli Suhbat Tarixi
          </span>
          <span className="text-[10px] text-zinc-500 font-mono">
            {messages.length} ta xabar
          </span>
        </div>

        <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const isSpeaking = speakingId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                    isUser
                      ? "bg-zinc-800 text-zinc-300 border border-zinc-700"
                      : "bg-red-600 text-white shadow-sm shadow-red-600/30"
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`space-y-1 max-w-[85%] ${isUser ? "items-end text-right" : "items-start text-left"}`}>
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-[10px] font-mono text-zinc-500">
                      {isUser ? "Siz (Ovoz)" : "YouTube AI"}
                    </span>
                    <span className="text-[9px] text-zinc-600">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-3.5 rounded-lg text-xs leading-relaxed ${
                      isUser
                        ? "bg-zinc-800 text-white border border-zinc-700 rounded-tr-none"
                        : "bg-[#111114] text-zinc-200 border border-zinc-800 rounded-tl-none"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  </div>

                  {/* Audio Controls for message */}
                  {!isUser && (
                    <div className="flex items-center gap-2 pt-1 px-1">
                      <button
                        onClick={() => speakText(msg.id, msg.text)}
                        className={`text-[11px] flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors cursor-pointer ${
                          isSpeaking
                            ? "bg-red-600 text-white"
                            : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="w-3 h-3 fill-white" />
                            <span>To‘xtatish</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-red-400" />
                            <span>Ovozda tinglash</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded bg-red-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-[#111114] border border-zinc-800 rounded-lg p-3.5 text-xs text-zinc-400 flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <span className="font-mono">YouTube AI tahlil qilmoqda...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>
    </div>
  );
};
