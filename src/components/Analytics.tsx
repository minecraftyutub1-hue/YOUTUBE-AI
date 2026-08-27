import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Search,
  ExternalLink,
  Info,
  TrendingUp,
  Eye,
  ThumbsUp,
  MessageSquare,
  Share2,
  Clock,
  Sparkles,
  Layers,
  Flame,
  AlertCircle,
  CheckCircle2,
  Lock,
  LogOut,
  Calendar,
  RefreshCw,
  Video,
  UserCheck,
  HelpCircle,
  SlidersHorizontal,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { RealVideoStats, RealChannelAnalytics } from "../types";

export const Analytics: React.FC = () => {
  const [activeMode, setActiveMode] = useState<"video" | "channel">("video");

  // Video Inspection State
  const [videoUrlInput, setVideoUrlInput] = useState<string>("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [videoLoading, setVideoLoading] = useState<boolean>(false);
  const [videoStats, setVideoStats] = useState<RealVideoStats | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoAiAnalysis, setVideoAiAnalysis] = useState<string | null>(null);
  const [videoAiLoading, setVideoAiLoading] = useState<boolean>(false);

  // Channel Analytics & OAuth State
  const [accessToken, setAccessToken] = useState<string>(() => {
    return localStorage.getItem("youtube_oauth_token") || "";
  });
  const [channelData, setChannelData] = useState<RealChannelAnalytics | null>(null);
  const [channelLoading, setChannelLoading] = useState<boolean>(false);
  const [channelError, setChannelError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<string>("28days");
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");
  const [channelAiAnalysis, setChannelAiAnalysis] = useState<string | null>(null);
  const [channelAiLoading, setChannelAiLoading] = useState<boolean>(false);
  const [showManualTokenInput, setShowManualTokenInput] = useState<boolean>(false);
  const [manualTokenVal, setManualTokenVal] = useState<string>("");

  // Sample real video URLs for quick test
  const sampleVideos = [
    { label: "Rick Astley (Never Gonna Give You Up)", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    { label: "MrBeast ($456,000 Squid Game)", url: "https://www.youtube.com/watch?v=0e3GPea1Tyg" },
    { label: "freeCodeCamp (Solidity Course)", url: "https://www.youtube.com/watch?v=M576WGiDBdQ" },
  ];

  // Fetch Video Stats from Backend
  const handleFetchVideoStats = async (targetUrl?: string) => {
    const queryUrl = targetUrl || videoUrlInput;
    if (!queryUrl.trim()) return;

    setVideoLoading(true);
    setVideoError(null);
    setVideoAiAnalysis(null);

    try {
      const res = await fetch("/api/youtube/video-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: queryUrl,
          accessToken: accessToken || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Video statistikasini olib bo'lmadi.");
      }

      setVideoStats(data);
    } catch (err: any) {
      setVideoError(err.message || "Video statistikasini olishda xatolik yuz berdi.");
      setVideoStats(null);
    } finally {
      setVideoLoading(false);
    }
  };

  // Fetch AI explanation for Video Stats
  const handleExplainVideoWithAi = async () => {
    if (!videoStats) return;
    setVideoAiLoading(true);
    try {
      const res = await fetch("/api/youtube/ai-explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "video",
          title: videoStats.title,
          stats: {
            views: videoStats.views,
            likes: videoStats.likes,
            comments: videoStats.comments,
            subscribers: videoStats.subscribers,
            source: videoStats.source,
            duration: videoStats.durationFormatted,
          },
        }),
      });
      const data = await res.json();
      setVideoAiAnalysis(data.analysis || "Tahlil yakunlandi.");
    } catch {
      setVideoAiAnalysis("AI tahlilini olishda xatolik yuz berdi.");
    } finally {
      setVideoAiLoading(false);
    }
  };

  // Channel Analytics Fetcher
  const handleFetchChannelAnalytics = async (tokenOverride?: string) => {
    const token = tokenOverride || accessToken;
    if (!token) {
      setChannelError("YouTube akkauntingizni ulash kerak.");
      return;
    }

    setChannelLoading(true);
    setChannelError(null);
    setChannelAiAnalysis(null);

    try {
      const res = await fetch("/api/youtube/channel-analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: token,
          dateRange,
          customStartDate: customStart || undefined,
          customEndDate: customEnd || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.removeItem("youtube_oauth_token");
          setAccessToken("");
        }
        throw new Error(data.error || "⚠️ YouTube Analytics API ulanmagan yoki xatolik yuz berdi.");
      }

      setChannelData(data);
    } catch (err: any) {
      setChannelError(err.message || "Kanal analytics ma'lumotlarini yuklashda xatolik yuz berdi.");
      setChannelData(null);
    } finally {
      setChannelLoading(false);
    }
  };

  // Google OAuth Login
  const handleConnectOAuth = async () => {
    try {
      const res = await fetch("/api/auth/google/url");
      const data = await res.json();

      if (!data.url) {
        setChannelError("OAuth URL ni olib bo'lmadi.");
        return;
      }

      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        data.url,
        "GoogleYouTubeOAuth",
        `width=${width},height=${height},top=${top},left=${left},toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes`
      );

      const messageListener = (event: MessageEvent) => {
        if (event.data && event.data.type === "OAUTH_AUTH_SUCCESS") {
          const newToken = event.data.accessToken;
          if (newToken && !newToken.startsWith("auth_code_")) {
            setAccessToken(newToken);
            localStorage.setItem("youtube_oauth_token", newToken);
            handleFetchChannelAnalytics(newToken);
          } else {
            setChannelError("OAuth avtorizatsiyasi muvaffaqiyatli o'tdi, ammo serverda GOOGLE_CLIENT_SECRET sozlanmagan bo'lishi mumkin.");
          }
          window.removeEventListener("message", messageListener);
        } else if (event.data && event.data.type === "OAUTH_AUTH_ERROR") {
          setChannelError(`OAuth xatosi: ${event.data.error || "Noma'lum xato"}`);
          window.removeEventListener("message", messageListener);
        }
      };

      window.addEventListener("message", messageListener);
    } catch (err: any) {
      setChannelError(`OAuth ulanishida xatolik: ${err.message}`);
    }
  };

  const handleDisconnectOAuth = () => {
    localStorage.removeItem("youtube_oauth_token");
    setAccessToken("");
    setChannelData(null);
    setChannelError(null);
  };

  // AI explanation for Channel Analytics
  const handleExplainChannelWithAi = async () => {
    if (!channelData) return;
    setChannelAiLoading(true);
    try {
      const res = await fetch("/api/youtube/ai-explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "channel",
          title: channelData.channel.title,
          dateRangeLabel: channelData.dateRangeLabel,
          stats: {
            summary: channelData.summary,
            trafficSources: channelData.trafficSources,
            channelSubscribers: channelData.channel.subscribers,
            channelLifetimeViews: channelData.channel.lifetimeViews,
          },
        }),
      });
      const data = await res.json();
      setChannelAiAnalysis(data.analysis || "Tahlil yakunlandi.");
    } catch {
      setChannelAiAnalysis("AI tahlilini olishda xatolik yuz berdi.");
    } finally {
      setChannelAiLoading(false);
    }
  };

  // Initial video fetch on mount
  useEffect(() => {
    handleFetchVideoStats("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Top Banner & Mode Selector */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Rasmiy YouTube Statistika va Analytics Markazi
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Faqat rasmiy YouTube Data API v3 va YouTube Analytics API v2 orqali olingan HAQIQIY ma’lumotlar.
          </p>
        </div>

        {/* Real Data Strict Guarantee Badge */}
        <div className="px-3 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-emerald-300 font-bold text-xs font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>RASMIY API MA’LUMOTLARI • 100% REAL STATISTIKA</span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex border-b border-zinc-800 gap-2">
        <button
          id="tab-video-stats"
          onClick={() => setActiveMode("video")}
          className={`px-4 py-2.5 text-xs font-bold font-mono rounded-t-lg transition-colors flex items-center gap-2 cursor-pointer ${
            activeMode === "video"
              ? "bg-[#0E0E10] border-t border-x border-zinc-800 text-white border-b-2 border-b-red-500"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Video className="w-4 h-4 text-red-500" />
          <span>1. Ommaviy Video Statistikasi (Data API v3)</span>
        </button>

        <button
          id="tab-channel-analytics"
          onClick={() => {
            setActiveMode("channel");
            if (accessToken && !channelData) {
              handleFetchChannelAnalytics();
            }
          }}
          className={`px-4 py-2.5 text-xs font-bold font-mono rounded-t-lg transition-colors flex items-center gap-2 cursor-pointer ${
            activeMode === "channel"
              ? "bg-[#0E0E10] border-t border-x border-zinc-800 text-white border-b-2 border-b-emerald-500"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <BarChart3 className="w-4 h-4 text-emerald-400" />
          <span>2. Shaxsiy Kanal Analytics (YouTube Analytics API)</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* MODE 1: PUBLIC VIDEO STATS */}
      {/* ======================================================== */}
      {activeMode === "video" && (
        <div className="space-y-6">
          {/* URL Input Box */}
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
            <label className="block text-xs font-bold text-zinc-300 font-mono">
              YouTube Video yoki Shorts havolasini kiriting (Data API orqali real ko‘rsatkichlar olinadi):
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-2.5" />
                <input
                  id="video-url-input"
                  type="text"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFetchVideoStats()}
                  placeholder="https://www.youtube.com/watch?v=... yoki video ID"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded pl-10 pr-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500 font-mono"
                />
              </div>
              <button
                id="analytics-inspect-btn"
                onClick={() => handleFetchVideoStats()}
                disabled={videoLoading}
                className="px-5 py-2 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-red-900/20 transition-all cursor-pointer shrink-0 font-mono"
              >
                {videoLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <TrendingUp className="w-3.5 h-3.5" />}
                <span>{videoLoading ? "Yuklanmoqda..." : "REAL STATISTIKANI CHIQARISH"}</span>
              </button>
            </div>

            {/* Quick real video samples */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-zinc-400 font-mono">Tezkor haqiqiy namunalar:</span>
              {sampleVideos.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setVideoUrlInput(s.url);
                    handleFetchVideoStats(s.url);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message Display */}
          {videoError && (
            <div className="p-4 rounded-lg bg-red-950/40 border border-red-800/60 text-red-300 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{videoError}</p>
                <p className="text-[11px] text-red-400/80 mt-0.5">
                  Iltimos, video havolasi to‘g‘riligini tekshiring yoki video ochiq (public) ekanligiga ishonch hosil qiling.
                </p>
              </div>
            </div>
          )}

          {/* Video Stats Result Layout */}
          {videoStats && (
            <div className="space-y-6">
              {/* Retrieval Timestamp and Source Header */}
              <div className="flex flex-wrap items-center justify-between text-[11px] text-zinc-400 font-mono bg-zinc-900/60 p-3 rounded-lg border border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Manba: <strong className="text-zinc-200">{videoStats.source}</strong></span>
                </div>
                <div>
                  <span>Ma’lumot olingan vaqt: </span>
                  <strong className="text-zinc-200">
                    {new Date(videoStats.retrievedAt).toLocaleString("uz-UZ", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Card: Video Snippet Details (4 cols) */}
                <div className="lg:col-span-4 rounded-lg bg-[#0E0E10] border border-zinc-800 p-4 space-y-4">
                  <div className="relative aspect-video rounded overflow-hidden bg-zinc-900 border border-zinc-800">
                    <img
                      src={videoStats.thumbnailUrl}
                      alt={videoStats.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/90 text-[11px] font-mono text-white border border-zinc-700">
                      {videoStats.durationFormatted || "0:00"}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-white line-clamp-2 leading-snug">
                      {videoStats.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-2">
                      {videoStats.channelAvatar ? (
                        <img
                          src={videoStats.channelAvatar}
                          alt={videoStats.channelTitle}
                          className="w-6 h-6 rounded-full border border-zinc-700 object-cover"
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-300 font-bold">
                          YT
                        </div>
                      )}
                      <p className="text-xs text-zinc-300 font-medium truncate">
                        {videoStats.channelTitle}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded bg-zinc-900/80 border border-zinc-800 space-y-2 text-xs font-mono">
                    <div className="flex justify-between text-zinc-400">
                      <span>Video ID:</span>
                      <span className="text-red-400 font-bold">{videoStats.videoId}</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Joylashtirilgan sana:</span>
                      <span className="text-zinc-200">
                        {videoStats.publishedAt
                          ? new Date(videoStats.publishedAt).toLocaleDateString("uz-UZ")
                          : "Mavjud emas"}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Kanal Obunachilari:</span>
                      <span className="text-zinc-200 font-bold">
                        {videoStats.subscribers !== null
                          ? videoStats.subscribers.toLocaleString()
                          : videoStats.isSubscribersHidden
                          ? "Yashirilgan"
                          : "Real statistika mavjud emas"}
                      </span>
                    </div>
                    {videoStats.channelTotalVideos !== null && videoStats.channelTotalVideos !== undefined && (
                      <div className="flex justify-between text-zinc-400">
                        <span>Kanal Jami Videolari:</span>
                        <span className="text-zinc-200">{videoStats.channelTotalVideos.toLocaleString()} ta</span>
                      </div>
                    )}
                  </div>

                  <a
                    href={videoStats.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>YouTube da ko‘rish</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Right Area: Real Metrics & Restrictions Explanation (8 cols) */}
                <div className="lg:col-span-8 space-y-4">
                  {/* Real Stat Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Views Card */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <Eye className="w-4 h-4 text-blue-400" />
                          <span>Ko‘rishlar Soni (Views)</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">
                          {videoStats.views !== null ? "Real Ma’lumot" : "Mavjud emas"}
                        </span>
                      </div>
                      <p className="text-xl font-black text-white mt-2 font-mono">
                        {videoStats.views !== null
                          ? videoStats.views.toLocaleString()
                          : "Real ko‘rsatkich mavjud emas."}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                        Haqiqiy ommaviy YouTube ko‘rsatkichi
                      </p>
                    </div>

                    {/* Likes Card */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <ThumbsUp className="w-4 h-4 text-rose-400" />
                          <span>Layklar (Likes)</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">
                          {videoStats.likes !== null ? "Real Ma’lumot" : "Mavjud emas"}
                        </span>
                      </div>
                      <p className="text-xl font-black text-white mt-2 font-mono">
                        {videoStats.likes !== null
                          ? videoStats.likes.toLocaleString()
                          : "Real ko‘rsatkich mavjud emas."}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                        Haqiqiy ommaviy layklar soni
                      </p>
                    </div>

                    {/* Comments Card */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <MessageSquare className="w-4 h-4 text-purple-400" />
                          <span>Izohlar (Comments)</span>
                        </div>
                        <span className={`text-[10px] font-mono font-bold ${videoStats.comments !== null ? "text-emerald-400" : "text-amber-400"}`}>
                          {videoStats.comments !== null ? "Real Ma’lumot" : "OAuth Kerak"}
                        </span>
                      </div>
                      <p className="text-xl font-black text-white mt-2 font-mono">
                        {videoStats.comments !== null
                          ? videoStats.comments.toLocaleString()
                          : "—"}
                      </p>
                      <p className="text-[10px] text-amber-400/90 mt-1 font-sans">
                        {videoStats.comments !== null
                          ? "Jamoa muhokamasi"
                          : "Bu statistika uchun Google akkauntga ulanish kerak."}
                      </p>
                    </div>
                  </div>

                  {/* Honest Privacy Notices for CTR & Retention */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* CTR Status */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-zinc-300 font-mono">
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>CTR (Click-Through Rate):</span>
                      </div>
                      <p className="text-xs text-amber-400 font-semibold">
                        Bu statistika uchun Google akkauntga ulanish kerak.
                      </p>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        YouTube qoidalariga ko‘ra, CTR ommaviy API da mavjud emas. Faqat video egasi o‘z YouTube Studio Analytics hisobiga ulanganda ko‘rsatiladi.
                      </p>
                    </div>

                    {/* Retention Status */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-zinc-300 font-mono">
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Audience Retention:</span>
                      </div>
                      <p className="text-xs text-amber-400 font-semibold">
                        Bu statistika uchun Google akkauntga ulanish kerak.
                      </p>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        Tomoshabin ushlab qolish egri chizig‘i YouTube maxfiy metrikasi bo‘lib, ommaviy videolarda soxtalashtirilmaydi.
                      </p>
                    </div>
                  </div>

                  {/* AI Explanation on REAL data */}
                  <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-red-500" />
                        <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                          Gemini AI Ekspert Xulosasi (Faqat Haqiqiy Ma’lumotlar Asosida)
                        </h4>
                      </div>
                      <button
                        id="btn-ai-explain-video"
                        onClick={handleExplainVideoWithAi}
                        disabled={videoAiLoading}
                        className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-mono flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {videoAiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-red-400" />}
                        <span>{videoAiLoading ? "Tahlil qilinmoqda..." : "AI Tahlilini Olish"}</span>
                      </button>
                    </div>

                    {videoAiAnalysis ? (
                      <div className="p-3.5 rounded bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-300 space-y-2 whitespace-pre-line leading-relaxed">
                        {videoAiAnalysis}
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        "AI Tahlilini Olish" tugmasini bosing — Gemini olingan haqiqiy YouTube ko‘rsatkichlarini chuqur tahlil qilib, amaliy tavsiyalar beradi.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 2: PRIVATE CHANNEL ANALYTICS (OAUTH & ANALYTICS API) */}
      {/* ======================================================== */}
      {activeMode === "channel" && (
        <div className="space-y-6">
          {/* OAuth Status Banner */}
          {!accessToken ? (
            <div className="p-8 rounded-lg bg-[#0E0E10] border border-zinc-800 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-amber-500/10 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/20">
                <Lock className="w-7 h-7" />
              </div>
              <div className="max-w-xl mx-auto space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs font-bold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>YouTube Analytics API ulanmagan</span>
                </div>
                <h3 className="text-base font-bold text-white">
                  Shaxsiy Kanal Analytics Ko‘rsatkichlari
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Kanalning haqiqiy tomosha vaqti, auditoriya manbalari, kunlik ko‘rishlar dinamikasi va sof obunachilar hisobotini ko‘rish uchun rasmiy YouTube hisobingiz bilan ulanish talab etiladi. Platformada hech qanday soxta ma’lumot generatsiya qilinmaydi.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  id="btn-oauth-connect"
                  onClick={handleConnectOAuth}
                  className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold font-mono flex items-center gap-2 shadow-lg shadow-red-900/30 transition-all cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Google bilan Ulanish (YouTube OAuth)</span>
                </button>

                <button
                  onClick={() => setShowManualTokenInput(!showManualTokenInput)}
                  className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono border border-zinc-800 transition-colors cursor-pointer"
                >
                  OAuth Tokenni qo‘lda kiritish
                </button>
              </div>

              {showManualTokenInput && (
                <div className="max-w-md mx-auto pt-4 space-y-2 text-left">
                  <label className="block text-[11px] text-zinc-400 font-mono">
                    Google OAuth Access Token (ya_29...):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={manualTokenVal}
                      onChange={(e) => setManualTokenVal(e.target.value)}
                      placeholder="Access token kiriting"
                      className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-1.5 text-xs text-white font-mono outline-none focus:border-red-500"
                    />
                    <button
                      onClick={() => {
                        if (manualTokenVal.trim()) {
                          setAccessToken(manualTokenVal.trim());
                          localStorage.setItem("youtube_oauth_token", manualTokenVal.trim());
                          handleFetchChannelAnalytics(manualTokenVal.trim());
                        }
                      }}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer"
                    >
                      Ulash
                    </button>
                  </div>
                </div>
              )}

              <div className="p-3 rounded bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 max-w-lg mx-auto flex items-center gap-2 text-left font-mono">
                <Info className="w-4 h-4 text-zinc-500 shrink-0" />
                <span>
                  Haqiqiylik kafolati: Ma’lumotlar faqat rasmiy YouTube Analytics API orqali olinadi. Soxta qiymatlar ko‘rsatilmaydi.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Connected Header Bar */}
              <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {channelData?.channel.avatar ? (
                    <img
                      src={channelData.channel.avatar}
                      alt={channelData.channel.title}
                      className="w-10 h-10 rounded-full border border-zinc-700 object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-red-600/20 text-red-400 border border-red-600/30 flex items-center justify-center font-bold">
                      <UserCheck className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {channelData?.channel.title || "Ulangan YouTube Kanal"}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-mono font-bold border border-emerald-500/20">
                        OAuth Faol ✅
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                      {channelData?.channel.subscribers !== null && channelData?.channel.subscribers !== undefined
                        ? `${channelData.channel.subscribers.toLocaleString()} obunachi`
                        : "Obunachilar yashirilgan"} • {channelData?.channel.totalVideos || 0} ta video
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleFetchChannelAnalytics()}
                    disabled={channelLoading}
                    className="px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${channelLoading ? "animate-spin" : ""}`} />
                    <span>Yangilash</span>
                  </button>

                  <button
                    onClick={handleDisconnectOAuth}
                    className="px-3 py-1.5 rounded bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-xs font-mono text-red-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Chiqish</span>
                  </button>
                </div>
              </div>

              {/* Date Range Selector */}
              <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                      Hisobot Davri (Date Range)
                    </span>
                  </div>
                  {channelData && (
                    <span className="text-[11px] text-zinc-400 font-mono">
                      {channelData.dateRangeLabel}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "today", label: "Bugun" },
                    { id: "yesterday", label: "Kecha" },
                    { id: "7days", label: "Oxirgi 7 kun" },
                    { id: "28days", label: "Oxirgi 28 kun (Standart)" },
                    { id: "90days", label: "Oxirgi 90 kun" },
                    { id: "custom", label: "Maxsus davr (Custom)" },
                  ].map((range) => (
                    <button
                      key={range.id}
                      onClick={() => {
                        setDateRange(range.id);
                        if (range.id !== "custom") {
                          // Auto trigger with selected preset
                        }
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-mono transition-colors cursor-pointer ${
                        dateRange === range.id
                          ? "bg-emerald-600 text-white font-bold"
                          : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                      }`}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>

                {dateRange === "custom" && (
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <div>
                      <label className="block text-[10px] text-zinc-500 font-mono mb-1">Boshlanish:</label>
                      <input
                        type="date"
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value)}
                        className="bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white font-mono outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 font-mono mb-1">Tugash:</label>
                      <input
                        type="date"
                        value={customEnd}
                        onChange={(e) => setCustomEnd(e.target.value)}
                        className="bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white font-mono outline-none"
                      />
                    </div>
                    <button
                      onClick={() => handleFetchChannelAnalytics()}
                      className="mt-4 px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer"
                    >
                      Hisobotni Ko‘rsatish
                    </button>
                  </div>
                )}
              </div>

              {/* Error Display */}
              {channelError && (
                <div className="p-5 rounded-lg bg-amber-950/30 border border-amber-800/60 text-amber-300 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-mono font-bold text-amber-400">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>YouTube Analytics API ulanmagan</span>
                  </div>
                  <p className="text-zinc-300 leading-relaxed font-mono">
                    {channelError}
                  </p>
                  <p className="text-[11px] text-zinc-400 font-sans">
                    Iltimos, Google akkauntingiz orqali qayta kiring yoki boshqa hisobot davrini tanlang. Soxta statistika generatsiya qilinmaydi.
                  </p>
                </div>
              )}

              {/* Real Analytics Data Display */}
              {channelData && (
                <div className="space-y-6">
                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {/* Views */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <Eye className="w-3.5 h-3.5 text-blue-400" />
                        <span>Ko‘rishlar (Views)</span>
                      </div>
                      <p className="text-xl font-black text-white mt-1.5 font-mono">
                        {channelData.summary.views.toLocaleString()}
                      </p>
                      <span className="text-[10px] text-zinc-500 font-mono">Haqiqiy jami ko‘rishlar</span>
                    </div>

                    {/* Watch Time */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Tomosha Vaqti</span>
                      </div>
                      <p className="text-xl font-black text-white mt-1.5 font-mono">
                        {channelData.summary.watchTimeHours} soat
                      </p>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        ({channelData.summary.watchTimeMinutes.toLocaleString()} daqiqa)
                      </span>
                    </div>

                    {/* Average View Duration */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                        <span>O‘rtacha Davomiylik</span>
                      </div>
                      <p className="text-xl font-black text-white mt-1.5 font-mono">
                        {channelData.summary.averageViewDurationFormatted}
                      </p>
                      <span className="text-[10px] text-zinc-500 font-mono">Bir tomoshabinga o‘rtacha</span>
                    </div>

                    {/* Net Subscribers */}
                    <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Sof Obunachilar</span>
                      </div>
                      <p className="text-xl font-black text-white mt-1.5 font-mono">
                        {channelData.summary.netSubscribers >= 0
                          ? `+${channelData.summary.netSubscribers}`
                          : channelData.summary.netSubscribers}
                      </p>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        +{channelData.summary.subscribersGained} / -{channelData.summary.subscribersLost}
                      </span>
                    </div>
                  </div>

                  {/* Real Charts: Daily Views & Watch Time Trend (Recharts) */}
                  <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                          Kunlik Ko‘rishlar va Tomosha Vaqti Dinamikasi (Grafik)
                        </h4>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          YouTube Analytics API tomonidan taqdim etilgan aniq kunlik nuqtalar
                        </p>
                      </div>
                    </div>

                    {channelData.dailyData.length > 0 ? (
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={channelData.dailyData}
                            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="viewGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="watchGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                            <XAxis
                              dataKey="date"
                              stroke="#71717a"
                              fontSize={10}
                              tickFormatter={(d) => d.slice(5)}
                            />
                            <YAxis stroke="#71717a" fontSize={10} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#18181b",
                                borderColor: "#27272a",
                                borderRadius: "6px",
                                fontSize: "11px",
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: "11px" }} />
                            <Area
                              type="monotone"
                              dataKey="views"
                              name="Ko‘rishlar (Views)"
                              stroke="#ef4444"
                              fillOpacity={1}
                              fill="url(#viewGradient)"
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="watchTimeMinutes"
                              name="Tomosha Vaqti (Daqiqa)"
                              stroke="#10b981"
                              fillOpacity={1}
                              fill="url(#watchGradient)"
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="h-40 flex items-center justify-center text-zinc-500 text-xs font-mono">
                        Tanlangan davr uchun kunlik ma’lumotlar mavjud emas.
                      </div>
                    )}
                  </div>

                  {/* Real Detailed Data Table (Kunlik Haqiqiy Natijalar Jadvali) */}
                  <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                          Kunlik Real Natijalar Jadvali (YouTube Analytics)
                        </h4>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          Rasmiy API orqali qabul qilingan har bir kunlik yozuv
                        </p>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono">
                        Jami: {channelData.dailyData.length} kun
                      </span>
                    </div>

                    {channelData.dailyData.length > 0 ? (
                      <div className="overflow-x-auto rounded border border-zinc-800">
                        <table className="w-full text-left text-xs font-mono">
                          <thead className="bg-zinc-900 text-zinc-400 border-b border-zinc-800">
                            <tr>
                              <th className="py-2.5 px-3">Sana</th>
                              <th className="py-2.5 px-3 text-right">Ko‘rishlar</th>
                              <th className="py-2.5 px-3 text-right">Tomosha Vaqti (Daqiqa)</th>
                              <th className="py-2.5 px-3 text-right">O‘rtacha Davomiylik</th>
                              <th className="py-2.5 px-3 text-right">Obunachilar O‘sishi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/60 bg-[#0E0E10]">
                            {channelData.dailyData.map((row, idx) => (
                              <tr key={idx} className="hover:bg-zinc-900/40 transition-colors">
                                <td className="py-2.5 px-3 text-zinc-200 font-semibold">{row.date}</td>
                                <td className="py-2.5 px-3 text-right text-blue-400 font-bold">
                                  {row.views.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right text-emerald-400 font-bold">
                                  {row.watchTimeMinutes.toLocaleString()} daq
                                </td>
                                <td className="py-2.5 px-3 text-right text-zinc-300">
                                  {Math.floor(row.averageViewDuration / 60)}:{(row.averageViewDuration % 60).toString().padStart(2, "0")}
                                </td>
                                <td className={`py-2.5 px-3 text-right font-bold ${
                                  (row.subscribersGained - row.subscribersLost) > 0
                                    ? "text-emerald-400"
                                    : (row.subscribersGained - row.subscribersLost) < 0
                                    ? "text-rose-400"
                                    : "text-zinc-400"
                                }`}>
                                  {(row.subscribersGained - row.subscribersLost) > 0 ? "+" : ""}
                                  {row.subscribersGained - row.subscribersLost}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500 font-mono py-4 text-center">
                        Tanlangan davr uchun jadval ma’lumotlari mavjud emas.
                      </p>
                    )}
                  </div>

                  {/* Real Traffic Sources Breakdown */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
                      <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                        Haqiqiy Trafik Manbalari (YouTube Analytics)
                      </h4>

                      {channelData.trafficSources.length > 0 ? (
                        <div className="space-y-3">
                          {channelData.trafficSources.map((ts, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-xs font-mono">
                                <span className="text-zinc-300">{ts.labelUz}</span>
                                <span className="text-white font-bold">
                                  {ts.percentage}% ({ts.views.toLocaleString()} ko‘rish)
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-red-500 rounded-full"
                                  style={{ width: `${Math.min(100, ts.percentage)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-500 font-mono">
                          Trafik manbalari statistikasi mavjud emas.
                        </p>
                      )}
                    </div>

                    {/* AI Channel Advisor */}
                    <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-emerald-400" />
                            <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                              Real Ko‘rsatkichlar Bo‘yicha AI Xulosasi
                            </h4>
                          </div>
                        </div>

                        {channelAiAnalysis ? (
                          <div className="p-3.5 rounded bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-300 space-y-2 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                            {channelAiAnalysis}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Gemini sizning kanalingizdagi real ko‘rishlar, tomosha vaqti va trafik manbalarini o‘rganib chiqib, o‘sish uchun aniq 3 ta qadamni ko‘rsatib beradi.
                          </p>
                        )}
                      </div>

                      <button
                        id="btn-ai-explain-channel"
                        onClick={handleExplainChannelWithAi}
                        disabled={channelAiLoading}
                        className="mt-4 w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {channelAiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        <span>{channelAiLoading ? "AI Tahlil qilmoqda..." : "Kanalimni AI Bilan Tahlil Qilish"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
