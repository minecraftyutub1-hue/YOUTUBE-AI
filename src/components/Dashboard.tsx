import React, { useState } from "react";
import {
  Sparkles,
  Mic,
  Video,
  Scissors,
  BarChart3,
  Search,
  Image as ImageIcon,
  GraduationCap,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Play,
  Zap,
  Flame,
  Award,
  Clock,
  ThumbsUp,
  Eye,
  Sliders,
} from "lucide-react";
import { TabType } from "../types";

interface DashboardProps {
  setActiveTab: (tab: TabType) => void;
  onSelectPrompt?: (prompt: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  setActiveTab,
  onSelectPrompt,
}) => {
  // Channel Growth Calculator State
  const [subscribers, setSubscribers] = useState<number>(1250);
  const [avgViews, setAvgViews] = useState<number>(850);
  const [ctr, setCtr] = useState<number>(4.8);
  const [retention, setRetention] = useState<number>(42);

  // Quick Prompt list in Uzbek
  const quickPrompts = [
    "Nega videolarim kam ko‘rishlar olyapti?",
    "IT va texnologiya mavzusida 10 ta viral Shorts g‘oyasi ber.",
    "Dastlabki 30 soniyada tomoshabinni ushlab qolish sirlari nima?",
    "O‘yin videosi uchun yuqori CTR li inglizcha nomlar yaratib ber.",
    "YouTube SEO va algoritmini noldan o‘rgat.",
  ];

  const handleLaunchChatPrompt = (prompt: string) => {
    if (onSelectPrompt) {
      onSelectPrompt(prompt);
    }
    setActiveTab("chat");
  };

  // Calculate channel health score
  const calculateScore = () => {
    let score = 50;
    if (ctr >= 6.0) score += 20;
    else if (ctr >= 4.5) score += 10;
    else score -= 10;

    if (retention >= 50) score += 25;
    else if (retention >= 40) score += 15;
    else score -= 10;

    const viewSubRatio = avgViews / Math.max(subscribers, 1);
    if (viewSubRatio > 0.5) score += 15;
    else if (viewSubRatio > 0.2) score += 10;

    return Math.min(Math.max(score, 20), 99);
  };

  const channelScore = calculateScore();

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-12">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-lg bg-[#0E0E10] border border-zinc-800 p-4 sm:p-5 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold tracking-wider uppercase font-mono">
                <Flame className="w-3 h-3 text-red-500" />
                <span>BEPUL GEMINI BOSQICHI FAOLLASHTIRILGAN</span>
              </span>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
                AI suhbat — O‘ZBEKCHA
              </span>
              <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-bold">
                YouTube SEO — ENGLISH
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Kanalingizni <span className="text-red-500 font-extrabold">YOUTUBE AI</span> bilan o‘stiring
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Tomoshabin ushlab qolish tahlili, yuqori CTR li SEO generatsiyasi, professional muqovalar studiyasi, brauzerda video montaj va AI ustoz.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              id="dash-start-analyzer"
              onClick={() => setActiveTab("analyzer")}
              className="px-3.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-medium flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              <span>Videoni Tahlil Qilish</span>
            </button>
            <button
              id="dash-start-voice"
              onClick={() => setActiveTab("voice")}
              className="px-3.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-red-400" />
              <span>Ovozli AI Suhbat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Creator Workflow Diagram */}
      <div className="rounded-lg bg-zinc-900/50 border border-zinc-800 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-white font-mono">
              Xavfsiz Mualliflik Ish Jarayoni
            </h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
            0 Avto-Yuklash Kafolati (Faqat Foydalanuvchi Boshqaradi)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded bg-zinc-800/40 border border-zinc-800 flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-red-500/20 text-red-400 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono">
              1
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-200 font-mono">YUKLASH VA TAHLIL</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-tight">
                Videoni yuklang yoki havola bering — AI dastlabki 5 soniya va ushlab qolishni tahlil qiladi.
              </p>
            </div>
          </div>

          <div className="p-3 rounded bg-zinc-800/40 border border-zinc-800 flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono">
              2
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-200 font-mono">AI TAVSIYALARI</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-tight">
                Gemini 10 ta sarlavha, qirqish nuqtalari, muqova g‘oyalari va inglizcha SEO yaratadi.
              </p>
            </div>
          </div>

          <div className="p-3 rounded bg-zinc-800/40 border border-zinc-800 flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono">
              3
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-200 font-mono">MONTAJ VA TANLOV</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-tight">
                Qirqishlarni tekshiring, 9:16 Shorts formatiga moslang va subtitr qo‘shing.
              </p>
            </div>
          </div>

          <div className="p-3 rounded bg-zinc-800/40 border border-zinc-800 flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono">
              4
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-200 font-mono">EKSPORT VA YUKLASH</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-tight">
                Tayyor videoni kompyuteringizga yuklab oling va YouTube ga mustaqil yuklang.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 8 Core Feature Launchers Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 font-mono">
            <Sparkles className="w-3.5 h-3.5 text-red-500" />
            <span>Asosiy Vositalar To‘plami</span>
          </h3>
          <span className="text-[10px] text-zinc-500 font-mono">100% Bepul Gemini Bosqichi</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. AI Chat */}
          <div
            id="dash-card-chat"
            onClick={() => setActiveTab("chat")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-red-500/10 text-red-400 flex items-center justify-center border border-red-500/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-red-400 transition-colors">
                  AI Yutuber Chat
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Strategiya savollari, ko‘rishlar kamayishi sabablari va tezkor ssenariylar.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-red-400 font-mono">
              <span>Chatni ochish</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 2. Voice AI */}
          <div
            id="dash-card-voice"
            onClick={() => setActiveTab("voice")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                <Mic className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">
                  Ovozli AI Suhbat
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Gemini bilan ovoz orqali jonli muloqot qiling va bepul ovozli javoblarni tinglang.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-rose-400 font-mono">
              <span>Gapirishni boshlash</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 3. Video Analyzer */}
          <div
            id="dash-card-analyzer"
            onClick={() => setActiveTab("analyzer")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">
                  Video Tahlilchi
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Ilgak balli, zerikarli joylarni aniqlash, qirqish tavsiyalari va Shorts roliklar.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-purple-400 font-mono">
              <span>Videoni tahlil qilish</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 4. AI Video Editor */}
          <div
            id="dash-card-editor"
            onClick={() => setActiveTab("editor")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                <Scissors className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">
                  Video Montaj Studiyasi
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Qirqish, bo‘lish, 16:9 / 9:16 formatlar, subtitrlar va brauzerdan eksport.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-blue-400 font-mono">
              <span>Studiyani ochish</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 5. Title & SEO */}
          <div
            id="dash-card-seo"
            onClick={() => setActiveTab("seo")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                  Sarlavha va SEO Dvigateli
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  10 ta yuqori CTR li inglizcha nom, tavsif, teglar, kalit so‘zlar va nusxa olish.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-amber-400 font-mono">
              <span>SEO generatsiyasi</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 6. Thumbnail AI */}
          <div
            id="dash-card-thumb"
            onClick={() => setActiveTab("thumbnail")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                  Muqova (Thumbnail) AI Studiyasi
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Vizual kompozitsiya rejalari, katta kontrastli matnlar va 1280x720 kanvas.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-emerald-400 font-mono">
              <span>Muqova yaratish</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 7. Video Ideas */}
          <div
            id="dash-card-ideas"
            onClick={() => setActiveTab("ideas")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-cyan-400 transition-colors">
                  Viral Video G‘oyalari
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Shorts va katta videolar uchun g‘oyalar, 5 soniyali ilgaklar va ssenariylar.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-cyan-400 font-mono">
              <span>G‘oyalarni olish</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          {/* 8. AI Teacher */}
          <div
            id="dash-card-teacher"
            onClick={() => setActiveTab("teacher")}
            className="group p-4 rounded-lg bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-8 h-8 rounded bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors">
                  YouTube AI Ustoz
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Algoritm, ushlab qolish psixologiyasi, monetizatsiya darslari va testlar.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-indigo-400 font-mono">
              <span>O‘rganishni boshlash</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Section: Quick Gemini Launchers + Channel Health Auditor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Quick Prompt Chips */}
        <div className="lg:col-span-6 rounded-lg bg-zinc-900/50 border border-zinc-800 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 font-mono">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Tezkor AI Savollari</span>
              </h3>
              <span className="text-[10px] text-zinc-500 font-mono">Gemini ga bering</span>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Istalgan savolni bosing va darhol AI tahlilini oling:
            </p>

            <div className="space-y-1.5">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  id={`quick-prompt-btn-${idx}`}
                  onClick={() => handleLaunchChatPrompt(p)}
                  className="w-full text-left p-2.5 rounded bg-black/50 hover:bg-zinc-800/80 border border-zinc-800 text-xs text-zinc-300 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <span className="group-hover:text-white truncate pr-2">{p}</span>
                  <ArrowRight className="w-3 h-3 text-zinc-500 group-hover:text-red-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500">Maxsus savolingiz bormi?</span>
            <button
              onClick={() => setActiveTab("chat")}
              className="text-xs font-medium text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer font-mono"
            >
              <span>Chatni ochish</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Right Column: Channel Health & Metric Simulator */}
        <div className="lg:col-span-6 rounded-lg bg-zinc-900/50 border border-zinc-800 p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 font-mono">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Kanal Salomatligi Simulyatori</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold border border-emerald-500/20">
              Ball: {channelScore}/100
            </span>
          </div>
          <p className="text-xs text-zinc-400 mb-3">
            Kanal ko‘rsatkichlarini o‘zgartirib YouTube tavsiya ballini baholang:
          </p>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1">
                <span>Obunachilar</span>
                <span className="font-mono text-white">{subscribers.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100"
                max="50000"
                step="100"
                value={subscribers}
                onChange={(e) => setSubscribers(Number(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1">
                <span>O‘rtacha Ko‘rishlar Soni</span>
                <span className="font-mono text-white">{avgViews.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="50"
                max="25000"
                step="50"
                value={avgViews}
                onChange={(e) => setAvgViews(Number(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1">
                <span>Bosishlar Nisbati (CTR)</span>
                <span className="font-mono text-white">{ctr.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="15.0"
                step="0.1"
                value={ctr}
                onChange={(e) => setCtr(Number(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1">
                <span>Tomoshabinni Ushlab Qolish (Retention)</span>
                <span className="font-mono text-white">{retention}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="85"
                step="1"
                value={retention}
                onChange={(e) => setRetention(Number(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>

          {/* Diagnosis Box */}
          <div className="mt-3 p-2.5 rounded bg-zinc-800/40 border border-zinc-800 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-zinc-200 mb-0.5 font-mono">
              <TrendingUp className="w-3.5 h-3.5 text-red-400" />
              <span>
                {channelScore >= 80
                  ? "🔥 Kuchli Virallik Potensiali"
                  : channelScore >= 60
                  ? "⚡ Yaxshi O‘sish (Muqova va Sarlavhani kuchaytirish kerak)"
                  : "⚠️ Ushlab Qolish va CTR da Muammo Bor"}
              </span>
            </div>
            <p className="text-zinc-400 text-[11px] leading-relaxed">
              {ctr < 4.5
                ? "Sizning CTR ko‘rsatkichingiz YouTube ning 4.5% o‘rtacha mezonidan past. CTR ni oshirish uchun Sarlavha va SEO bo‘limida yangi nomlar yarating."
                : retention < 40
                ? "Ushlab qolish 40% dan past. Video Tahlilchi yordamida dastlabki jimliklarni qirqib tashlang va dastlabki 5 soniyani kuchaytiring."
                : "Ajoyib mutanosiblik! Videolaringiz YouTube bosh sahifasi algoritmi talablariga to‘liq javob beradi. Video G‘oyalar bo‘limidan yangi mavzular tanlang."}
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between">
            <span className="text-[10px] text-zinc-500 font-mono">Haqiqiy YouTube API ma'lumotlari:</span>
            <button
              onClick={() => setActiveTab("analytics")}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-mono font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Real Statistika Bo‘limi</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

