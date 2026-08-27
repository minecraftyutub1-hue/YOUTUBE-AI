import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  Trash2,
  Download,
  AlertCircle,
  RefreshCw,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Flame,
  Globe,
} from "lucide-react";
import { ChatMessage } from "../types";
import { safeFetchJson } from "../utils/api";

interface AiChatProps {
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

export const AiChat: React.FC<AiChatProps> = ({
  initialPrompt,
  onClearInitialPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("yt_ai_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [
      {
        id: "msg-welcome",
        role: "model",
        text: `👋 **YOUTUBE AI ga xush kelibsiz!**

Men Google Gemini bepul modeli asosida ishlovchi sizning professional **YouTube strategingiz va o‘sish bo‘yicha AI yordamchingizman**.

Kanal rivoji bo‘yicha har qanday savolingizni so‘rang:
* 🎯 **"Videom nega kam ko‘rilyapti?"**
* ⚡ **"10 ta Shorts g‘oyasi ber."**
* 🔍 **"Videomni tahlil qilib ber."**
* ✍️ **"Zo‘r va yuqori CTR nom yozib ber."**
* 🚀 **"YouTube SEO sirlarini o‘rgat."**`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Speech Recognition state
  const [isListening, setIsListening] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const samplePrompts = [
    "Videom nega kam ko‘rilyapti?",
    "10 ta yangi Shorts g‘oyasi ber.",
    "Videomni tahlil qilib ber.",
    "Zo‘r va bosiluvchan nom yozib ber.",
    "YouTube SEO sirlarini o‘rgat.",
  ];

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem("yt_ai_chat_history", JSON.stringify(messages));
  }, [messages]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, isRetrying]);

  // Handle incoming initialPrompt
  useEffect(() => {
    if (initialPrompt) {
      sendMessage(initialPrompt);
      if (onClearInitialPrompt) onClearInitialPrompt();
    }
  }, [initialPrompt]);

  // Speech Recognition setup (Uzbek primary)
  const toggleSpeechRecognition = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      setSpeechStatus(null);
      return;
    }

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
        setIsListening(true);
        setSpeechStatus("🎤 Tinglayapman... Gapiring");
        setErrorMessage(null);
      };

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        if (event.error === "not-allowed") {
          setErrorMessage("Mikrofondan foydalanishga ruxsat berilmadi.");
        } else {
          setErrorMessage("Ovozni aniqlashda xatolik yuz berdi. Iltimos, qayta urining.");
        }
        setIsListening(false);
        setSpeechStatus(null);
      };

      recognition.onend = () => {
        setIsListening(false);
        setSpeechStatus(null);
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setErrorMessage("Mikrofonni ishga tushirib bo‘lmadi.");
      setIsListening(false);
    }
  };

  // Text to Speech playback (Uzbek-aware)
  const speakText = (id: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    // Clean markdown symbols for cleaner TTS
    const cleanText = text
      .replace(/[#*`_~[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const savedVoiceURI = localStorage.getItem("yt_ai_selected_voice");
    const voices = window.speechSynthesis.getVoices();

    if (savedVoiceURI) {
      const match = voices.find((v) => v.voiceURI === savedVoiceURI);
      if (match) utterance.voice = match;
    } else {
      const uzVoice = voices.find((v) => v.lang.startsWith("uz"));
      if (uzVoice) utterance.voice = uzVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setSpeakingId(id);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    window.speechSynthesis.speak(utterance);
  };

  // Stop all active TTS
  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    setErrorMessage(null);
    setInput("");
    stopSpeech();

    const userMessage: ChatMessage = {
      id: "usr-" + Date.now(),
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setLoading(true);

    try {
      const response = await safeFetchJson<any>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          history: newHistory.map((m) => ({ role: m.role, text: m.text })),
          context: "youtube_creator_growth",
        }),
      });

      const data = response.data || {};

      if (!response.ok) {
        if (data.isLimit || response.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || response.status === 503) {
          setErrorMessage("Google AI hozir juda band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "Google AI bilan aloqada xatolik yuz berdi.");
        }
        return;
      }

      const botText = data.reply || "Javob hosil qilib bo'lmadi.";
      const botMessageId = "bot-" + Date.now();
      const botMessage: ChatMessage = {
        id: botMessageId,
        role: "model",
        text: botText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMessage]);

      // Check Auto-TTS preference
      const autoTts = localStorage.getItem("yt_ai_auto_tts") === "true";
      if (autoTts) {
        setTimeout(() => {
          speakText(botMessageId, botText);
        }, 300);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Google AI hozir juda band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
      setIsRetrying(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRegenerate = () => {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMessage) {
      sendMessage(lastUserMessage.text);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Suhbatlar tarixini tozalashni xohlaysizmi?")) {
      stopSpeech();
      const initial: ChatMessage = {
        id: "msg-welcome-fresh",
        role: "model",
        text: "Suhbat tozalandi! Keyingi YouTube maslahati bo‘yicha qanday yordam bera olaman?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([initial]);
      setErrorMessage(null);
    }
  };

  const handleExportChat = () => {
    const chatText = messages
      .map((m) => `[${m.timestamp}] ${m.role === "user" ? "SIZ" : "YOUTUBE AI"}:\n${m.text}\n`)
      .join("\n----------------------------------------\n\n");
    const blob = new Blob([chatText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `YouTube_AI_Suhbat_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col bg-[#0A0A0B] border border-zinc-800 rounded-lg overflow-hidden">
      {/* Chat Top Subheader */}
      <div className="px-4 py-2.5 bg-[#0E0E10] border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-bold text-white tracking-wider uppercase font-mono">
              AI Suhbat — O‘ZBEKCHA
            </span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono hidden sm:inline">
            [Google Gemini Bepul Tier]
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id="chat-export-btn"
            onClick={handleExportChat}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer"
            title="Suhbatni matn fayli sifatida yuklab olish"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Eksport</span>
          </button>
          <button
            id="chat-clear-btn"
            onClick={handleClearChat}
            className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer"
            title="Suhbatni tozalash"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tozalash</span>
          </button>
        </div>
      </div>

      {/* Message History List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isSpeaking = speakingId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar Icon */}
              <div
                className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                  isUser
                    ? "bg-zinc-800 text-zinc-300 border border-zinc-700"
                    : "bg-red-600 text-white shadow-sm shadow-red-600/30"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble Container */}
              <div className={`space-y-1.5 max-w-[85%] sm:max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[10px] font-mono text-zinc-500">
                    {isUser ? "Siz" : "YouTube AI"}
                  </span>
                  <span className="text-[9px] text-zinc-600">{msg.timestamp}</span>
                </div>

                <div
                  className={`p-3.5 rounded-lg text-xs leading-relaxed break-words ${
                    isUser
                      ? "bg-zinc-800 text-white border border-zinc-700 rounded-tr-none"
                      : "bg-[#111114] text-zinc-200 border border-zinc-800 rounded-tl-none"
                  }`}
                >
                  <div className="whitespace-pre-wrap selection:bg-red-500 selection:text-white space-y-1.5">
                    {msg.text}
                  </div>
                </div>

                {/* Message Bottom Action Toolbar */}
                {!isUser && (
                  <div className="flex items-center gap-1.5 pt-0.5 px-1">
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="text-zinc-500 hover:text-zinc-300 text-[10px] flex items-center gap-1 p-1 hover:bg-zinc-800/60 rounded transition-colors cursor-pointer"
                      title="Nusxa olish"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400 font-mono">Nusxalandi</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Nusxa olish</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => speakText(msg.id, msg.text)}
                      className={`text-[10px] flex items-center gap-1 p-1 rounded transition-colors cursor-pointer ${
                        isSpeaking
                          ? "bg-red-500/20 text-red-400 border border-red-500/30"
                          : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/60"
                      }`}
                      title={isSpeaking ? "Ovozni to‘xtatish" : "Ovoz chiqarib o‘qish"}
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3 h-3 text-red-400 fill-red-400" />
                          <span className="text-red-400 font-mono font-bold">To‘xtatish</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-zinc-400" />
                          <span>Ovoz chiqarish</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading / Typing indicator */}
        {loading && (
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded bg-red-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#111114] border border-zinc-800 rounded-lg rounded-tl-none p-3.5 max-w-md">
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce"></div>
                </div>
                <span className="text-xs text-zinc-400 font-mono">
                  {isRetrying
                    ? "Google AI hozir band. Avtomatik qayta urinilmoqda..."
                    : "YouTube AI javob tayyorlamoqda..."}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Error Alert with prominent Uzbek Retry Button */}
        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleRegenerate}
                className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-red-900/30"
              >
                <RefreshCw className="w-3 h-3" />
                <span>QAYTA URINISH</span>
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sample Uzbek Prompt Chips */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 border-t border-zinc-800 bg-[#0E0E10]/50 overflow-x-auto flex items-center gap-2 scrollbar-none">
          <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono shrink-0">
            Tavsiya:
          </span>
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(p)}
              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 text-xs whitespace-nowrap transition-colors cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Speech Status Notice if Recording */}
      {speechStatus && (
        <div className="px-4 py-1.5 bg-red-500/10 border-t border-red-500/20 text-red-400 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
            <span className="font-medium font-mono">{speechStatus}</span>
          </div>
          <button
            onClick={toggleSpeechRecognition}
            className="text-[10px] uppercase font-bold text-red-400 hover:underline cursor-pointer"
          >
            To‘xtatish
          </button>
        </div>
      )}

      {/* Input Form Bar */}
      <div className="p-3 bg-[#0E0E10] border-t border-zinc-800 shrink-0">
        <div className="flex items-center gap-2">
          {/* Microphone button */}
          <button
            type="button"
            id="chat-mic-btn"
            onClick={toggleSpeechRecognition}
            className={`p-2.5 rounded transition-all cursor-pointer shrink-0 ${
              isListening
                ? "bg-red-600 text-white animate-pulse shadow-md shadow-red-600/40"
                : "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-700"
            }`}
            title={isListening ? "Ovozni to‘xtatish" : "Ovoz orqali gapirish (O‘zbekcha)"}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-red-400" />}
          </button>

          <textarea
            ref={inputRef}
            id="chat-input-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="YouTube bo‘yicha savolingizni yozing yoki mikrofonga gapiring (Enter — yuborish)..."
            className="flex-1 bg-zinc-900 text-zinc-100 placeholder-zinc-500 text-xs px-3.5 py-2.5 rounded border border-zinc-700 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 resize-none min-h-[38px] max-h-28"
          />

          <button
            type="button"
            id="chat-send-btn"
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="px-3.5 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:hover:bg-red-600 text-white text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-md shadow-red-900/20"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">YUBORISH</span>
          </button>
        </div>
      </div>
    </div>
  );
};
