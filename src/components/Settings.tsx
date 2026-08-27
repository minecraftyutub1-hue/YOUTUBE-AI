import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Sparkles,
  ShieldCheck,
  Trash2,
  Globe,
  CheckCircle2,
  AlertCircle,
  Play,
  RefreshCw,
  Cpu,
  Lock,
} from "lucide-react";

export const Settings: React.FC = () => {
  const [autoTts, setAutoTts] = useState<boolean>(() => {
    return localStorage.getItem("yt_ai_auto_tts") === "true";
  });
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(() => {
    return localStorage.getItem("yt_ai_selected_voice") || "";
  });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [hasUzbekVoice, setHasUzbekVoice] = useState<boolean>(false);
  const [testPlaying, setTestPlaying] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Load available speech synthesis voices
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const available = window.speechSynthesis.getVoices();
        setVoices(available);
        const uzVoice = available.some((v) => v.lang.startsWith("uz"));
        setHasUzbekVoice(uzVoice);
        if (!selectedVoiceURI && available.length > 0) {
          const preferred = available.find((v) => v.lang.startsWith("uz")) || available[0];
          setSelectedVoiceURI(preferred.voiceURI);
        }
      }
    };

    updateVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, [selectedVoiceURI]);

  // Handle Auto-TTS toggle
  const handleToggleAutoTts = (val: boolean) => {
    setAutoTts(val);
    localStorage.setItem("yt_ai_auto_tts", val ? "true" : "false");
    triggerSaved();
  };

  // Handle Voice selection
  const handleSelectVoice = (uri: string) => {
    setSelectedVoiceURI(uri);
    localStorage.setItem("yt_ai_selected_voice", uri);
    triggerSaved();
  };

  const triggerSaved = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  // Test Voice Speech
  const handleTestVoice = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const testText = "Salom! YOUTUBE AI ovozli yordamchisi sozlandi. Barcha YouTube strategiyalaringizni birgalikda rivojlantiramiz!";
    const utterance = new SpeechSynthesisUtterance(testText);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosen) {
      utterance.voice = chosen;
    }
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => setTestPlaying(true);
    utterance.onend = () => setTestPlaying(false);
    utterance.onerror = () => setTestPlaying(false);
    window.speechSynthesis.speak(utterance);
  };

  // Clear Chat history
  const handleClearChatHistory = () => {
    if (window.confirm("Barcha suhbatlar tarixini tozalashni xohlaysizmi?")) {
      localStorage.removeItem("yt_ai_chat_history");
      localStorage.removeItem("yt_ai_voice_history");
      alert("Suhbatlar tarixi tozalandi.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-600/10 border border-red-500/20 rounded-md text-red-500">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Tizim Sozlamalari (Settings)</h2>
            <p className="text-xs text-zinc-400">
              Ovoz, til, bepul Gemini AI modeli va YouTube xavfsizlik nazorati
            </p>
          </div>
        </div>
        {savedSuccess && (
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Saqlandi!</span>
          </div>
        )}
      </div>

      {/* Language & SEO Policy */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <Globe className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">Til va Qoidalar (Language Rules)</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-md">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-400 uppercase font-mono">AI Suhbat & Ovoz</span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-300 px-1.5 py-0.5 rounded font-mono">O‘ZBEKCHA</span>
            </div>
            <p className="text-xs text-zinc-400">
              Barcha savol-javoblar, ovozli muloqot, video tahlillari va darslar to‘liq o‘zbek tilida olib boriladi.
            </p>
          </div>

          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-md">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-blue-400 uppercase font-mono">YouTube SEO & Packaging</span>
              <span className="text-[10px] bg-blue-500/10 text-blue-300 px-1.5 py-0.5 rounded font-mono">ENGLISH</span>
            </div>
            <p className="text-xs text-zinc-400">
              Video nomlari (Titles), tavsiflar (Descriptions), teglar va rasm promptlari global algoritm uchun inglizcha yaratiladi.
            </p>
          </div>
        </div>
      </div>

      {/* TTS & Voice Controls */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-red-500" />
            <h3 className="text-sm font-semibold text-white">Ovozli O‘qish va Sintez (Text-to-Speech)</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Auto TTS:</span>
            <button
              onClick={() => handleToggleAutoTts(!autoTts)}
              className={`px-3 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                autoTts
                  ? "bg-red-600 text-white shadow-sm shadow-red-600/30"
                  : "bg-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {autoTts ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          AI javob berganda javobni ovoz chiqarib o‘qib berishni yoqish yoki o‘chirish.
        </p>

        {/* Voice Selector */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-zinc-300 font-medium">Qurilmadagi Mavjud Ovoz (Browser TTS Voice):</label>
            {!hasUzbekVoice && (
              <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded flex items-center gap-1 font-mono">
                <AlertCircle className="w-3 h-3" />
                O‘zbekcha ovoz qurilmangizda mavjud emas. Mavjud ovoz ishlatilmoqda.
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedVoiceURI}
              onChange={(e) => handleSelectVoice(e.target.value)}
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang}) {v.default ? "— Asosiy" : ""}
                </option>
              ))}
              {voices.length === 0 && <option value="">Tizim ovozlari yuklanmoqda...</option>}
            </select>

            <button
              onClick={handleTestVoice}
              disabled={testPlaying}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-red-400" />
              <span>{testPlaying ? "O‘qilmoqda..." : "Ovozni Sinash"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Free Tier Model Status */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">Google Gemini Modeli va Aloqa</h3>
          </div>
          <span className="text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold">
            BEPUL TIER FAOLLASHTIRILGAN
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded">
            <span className="text-zinc-500 block text-[10px] uppercase font-mono">Asosiy Model</span>
            <span className="text-white font-bold font-mono">gemini-3.7-flash</span>
          </div>
          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded">
            <span className="text-zinc-500 block text-[10px] uppercase font-mono">503 Qayta Urinish</span>
            <span className="text-emerald-400 font-bold font-mono">2s, 5s, 10s, 20s (Faol)</span>
          </div>
          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded">
            <span className="text-zinc-500 block text-[10px] uppercase font-mono">To‘lov Talabi</span>
            <span className="text-blue-400 font-bold font-mono">0$ (Hech qachon pullik emas)</span>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Google AI serverlari yuqori yuklanishga uchraganda (503 / 429), tizim avtomatik ravishda 2, 5, 10 va 20 soniya oralig‘ida qayta ulanishni amalga oshiradi.
        </p>
      </div>

      {/* YouTube Protection Guarantee */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <Lock className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">Kanal Xavfsizligi va Nazorat Kafolati</h3>
        </div>

        <div className="flex items-start gap-3 p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-md">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-zinc-300 leading-relaxed">
            <p className="font-semibold text-white">
              To‘liq Mualliflik Nazorati (No Auto-Publishing Policy):
            </p>
            <p className="text-zinc-400">
              YOUTUBE AI hech qachon sizning videolaringizni avtomatik ravishda YouTube kanalga yuklamaydi yoki kanal sozlamalarini o‘zgartirmaydi. Ish tartibi qat’iy: <strong>YUKLASH → TAHLIL → MONTAJ → EKSPORT → YUKLAB OLISH</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Clear Cache */}
      <div className="bg-[#0E0E10] border border-zinc-800 rounded-lg p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-white">Mahalliy Tarixni Tozalash (Clear Local History)</h4>
          <p className="text-xs text-zinc-400 mt-0.5">
            Qurilmangizda saqlangan suhbatlar va ovozli yozuvlar tarixini o‘chirish
          </p>
        </div>
        <button
          onClick={handleClearChatHistory}
          className="px-3.5 py-1.5 bg-red-600/10 hover:bg-red-600/20 border border-red-500/20 text-red-400 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Tarixni Tozalash</span>
        </button>
      </div>
    </div>
  );
};
