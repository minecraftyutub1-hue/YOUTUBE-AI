import React, { useState } from "react";
import {
  Search,
  Sparkles,
  Copy,
  Check,
  Flame,
  FileText,
  Hash,
  Tag,
  Key,
  Zap,
  TrendingUp,
  RefreshCw,
  Globe,
  AlertCircle,
} from "lucide-react";
import { SeoResult } from "../types";
import { safeFetchJson } from "../utils/api";

export const TitleAndSeo: React.FC = () => {
  const [topic, setTopic] = useState("How to start YouTube in 2026");
  const [niche, setNiche] = useState("Creator Economy & Tech");
  const [tone, setTone] = useState("High Click-Through Rate & Curiosity");
  const [keyword, setKeyword] = useState("YouTube growth 2026");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [seoData, setSeoData] = useState<SeoResult>({
    titles: [
      {
        title: "I Started a Brand New YouTube Channel in 2026 (Here's What Happened)",
        score: 98,
        category: "Real-World Experiment / Story",
        whyItWorks: "Promises honest, tested results in the current algorithmic climate.",
      },
      {
        title: "Why 99% Of New YouTubers Will Fail in 2026 (Avoid This Mistake)",
        score: 95,
        category: "Loss Aversion / Warning",
        whyItWorks: "Triggers fear of wasting time on outdated strategies.",
      },
      {
        title: "The ONLY YouTube Growth Strategy You Need in 2026 (Full Blueprint)",
        score: 94,
        category: "Definitive Authority / Simplicity",
        whyItWorks: "Cuts through information overload with a single clear guide.",
      },
      {
        title: "How to Get Your First 1,000 Subscribers in 30 Days (Step by Step)",
        score: 92,
        category: "Specific Outcome / Speed",
        whyItWorks: "Milestone goal paired with an achievable timeframe.",
      },
      {
        title: "5 YouTube Algorithm Secrets Only Full-Time Creators Know",
        score: 89,
        category: "Insider Knowledge / Curated List",
        whyItWorks: "Signals confidential advantage not taught by amateurs.",
      },
      {
        title: "Stop Posting YouTube Shorts Like This! (Do This Instead)",
        score: 88,
        category: "Pattern Interrupt / Contrarian",
        whyItWorks: "Forces active Shorts creators to question their routine.",
      },
      {
        title: "How Small Channels Are Getting Millions of Views Right Now",
        score: 86,
        category: "Underdog Relatability",
        whyItWorks: "High hope factor for beginners without existing audiences.",
      },
      {
        title: "The Exact Title & Thumbnail Formula That Blew Up My Channel",
        score: 85,
        category: "Packaging Breakdown",
        whyItWorks: "Directly solves the #1 creator struggle: getting clicks.",
      },
      {
        title: "Is YouTube Still Worth Starting in 2026? (Honest Truth)",
        score: 84,
        category: "Controversy / Decision Maker",
        whyItWorks: "High organic search volume for people hesitating to start.",
      },
      {
        title: "From 0 Views to 100,000 Views in 14 Days (Case Study)",
        score: 82,
        category: "Documented Case Study",
        whyItWorks: "Data-backed proof creates strong credibility.",
      },
    ],
    hooks: [
      {
        hook: `"If you're starting a YouTube channel this year, 90% of the advice from 2024 is completely dead. Here is the single algorithm change you MUST know..."`,
        retentionTactic: "Instant curiosity gap with high-stakes urgency in under 4 seconds.",
      },
      {
        hook: `"What if I told you that your video's first 5 seconds matter more than the next 10 minutes combined? Let me prove it to you right now."`,
        retentionTactic: "Bold provocative question that demands immediate visual validation.",
      },
      {
        hook: `"Stop editing your videos until you watch this breakdown. Doing this 1 thing will double your average view duration today."`,
        retentionTactic: "Pattern interrupt command with zero friction value promise.",
      },
    ],
    description: `🚀 Complete 2026 YouTube Growth Masterclass: How to start, grow, and monetize your channel from scratch!

In this video, I break down the exact algorithm changes, title frameworks, thumbnail contrast rules, and retention editing strategies that top creators use to get millions of views.

📌 TIMESTAMPS:
0:00 - The 2026 YouTube Algorithm Shift
1:30 - How to Find Low-Competition Viral Topics
4:15 - The High-CTR Title & Thumbnail Blueprint
7:45 - Retention Secrets: Hooking Viewers in 5s
10:30 - Monetization & Fast-Tracking 1,000 Subscribers
13:10 - Action Checklist for Your Next Upload

🔔 SUBSCRIBE for weekly creator strategies and YouTube SEO breakdowns!
💬 QUESTION OF THE DAY: What niche is your YouTube channel in? Let me know in the comments below!

#YouTubeGrowth #ContentCreator #GetMoreViews #YouTubeSEO #CreatorEconomy #YouTubeAlgorithm`,
    tags: "how to start youtube, youtube growth 2026, get more views on youtube, youtube algorithm, youtube seo, get 1000 subscribers, viral video tips, title and thumbnail strategy, creator economy, youtube tips",
    keywords: [
      "how to start a youtube channel",
      "youtube growth 2026",
      "youtube algorithm explained",
      "get more views on youtube",
      "get 1000 subscribers fast",
      "high ctr title formula",
      "clickable thumbnail tips",
      "youtube seo tutorial",
      "youtube monetization 2026",
      "viral shorts strategy",
      "retention editing secrets",
      "youtube creator guide",
    ],
    hashtags: [
      "#YouTubeGrowth",
      "#ContentCreator",
      "#YouTubeTips",
      "#GetMoreViews",
      "#YouTubeAlgorithm",
      "#YouTubeSEO",
      "#CreatorEconomy",
      "#ShortsGrowth",
      "#GetSubscribers",
      "#VideoMarketing",
    ],
  });

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await safeFetchJson<any>("/api/seo", {
        method: "POST",
        body: JSON.stringify({
          topic,
          niche,
          tone,
          targetKeyword: keyword,
        }),
      });

      const data = res.data || {};
      if (!res.ok) {
        if (data.isLimit || res.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || res.status === 503) {
          setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "SEO ma’lumotlarini yaratishda xatolik.");
        }
        return;
      }

      setSeoData(data);
    } catch {
      setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-red-500" />
            <h2 className="text-base font-bold text-white tracking-tight">
              YouTube Nomi & SEO Optimizatsiya Dvigateli
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            10 ta yuqori CTR nom, 3 ta viral ilgak, taym-kodli tavsif, teglar va kalit so‘zlar to‘plami
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
            AI suhbat — O‘ZBEKCHA
          </span>
          <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-bold">
            YouTube SEO — ENGLISH
          </span>
        </div>
      </div>

      {/* Generator Configuration Form */}
      <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Video Mavzusi yoki Asosiy Mazmuni (Uzbek yoki English)
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Masalan: 10 ta eng yaxshi AI dasturlar haftasiga 20 soat vaqt tejaydi"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Kanal Yo‘nalishi (Niche)</label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Masalan: Texnologiya, Gaming, Moliya"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Maqsadli Kalit So‘z (Ixtiyoriy)
            </label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Masalan: best productivity tools 2026"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Nom Strategiyasi / Uslubi</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            >
              <option value="High Click-Through Rate & Curiosity">Yuqori CTR & Qiziqish uyg‘otuvchi (Curiosity Gap)</option>
              <option value="Search Intent & Evergreen SEO">Qidiruv SEO & Doimiy aktual darslik</option>
              <option value="Controversial & Contrarian">Munozarali va Kutilmagan fikr</option>
              <option value="Story & Personal Transformation">Shaxsiy hikoya va real tajriba</option>
              <option value="Listicle & Fast Numbers">Raqamlar va Aniq ro‘yxat</option>
            </select>
          </div>
        </div>

        <button
          id="generate-seo-package-btn"
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className="w-full py-2.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-red-900/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>10 ta Nom, Ilgaklar va SEO paketi tayyorlanmoqda...</span>
            </>
          ) : (
            <>
              <Flame className="w-4 h-4" />
              <span>10 TA YUQORI CTR NOM VA TO‘LIQ SEO PAKETINI YARATISH</span>
            </>
          )}
        </button>

        {errorMessage && (
          <div className="p-3 rounded bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={handleGenerate}
              className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Qayta urinish</span>
            </button>
          </div>
        )}
      </div>

      {/* Results Section */}
      <div className="space-y-6">
        {/* 1. 10 High-CTR Titles */}
        <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <h3 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <Flame className="w-4 h-4 text-red-500" />
              <span>10 ta Yuqori CTR Video Nomlari (English)</span>
            </h3>
            <span className="text-[11px] text-zinc-500 font-mono">Nusxa olish uchun bosing</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {seoData.titles?.map((item, idx) => (
              <div
                key={idx}
                className="group p-3.5 rounded bg-zinc-900 border border-zinc-800 hover:border-red-500/40 transition-all flex flex-col justify-between space-y-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-medium font-mono">
                      {item.category}
                    </span>
                    <span
                      className={`text-xs font-mono font-black ${
                        item.score >= 90
                          ? "text-emerald-400"
                          : item.score >= 85
                          ? "text-amber-400"
                          : "text-zinc-300"
                      }`}
                    >
                      {item.score}/100 CTR
                    </span>
                  </div>
                  <h4 className="font-bold text-xs sm:text-sm text-white leading-snug">{item.title}</h4>
                  <p className="text-[11px] text-zinc-400 mt-1">{item.whyItWorks}</p>
                </div>

                <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-end">
                  <button
                    id={`copy-title-btn-${idx}`}
                    onClick={() => copyToClipboard(`title-${idx}`, item.title)}
                    className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedKey === `title-${idx}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-mono">Nusxalandi</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>NUSXA OLISH</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Viral Hooks */}
        {seoData.hooks && seoData.hooks.length > 0 && (
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
            <h3 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>3 ta Viral Dastlabki 5 Soniya Ilgaklari (Script Hook)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {seoData.hooks.map((h, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-2 text-xs"
                >
                  <div>
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">
                      Ilgak Varianti #{idx + 1}
                    </span>
                    <p className="text-zinc-200 mt-1 italic font-medium leading-relaxed">{h.hook}</p>
                    <p className="text-[11px] text-zinc-400 mt-2">
                      <strong className="text-white">Taktika: </strong>
                      {h.retentionTactic}
                    </p>
                  </div>

                  <button
                    id={`copy-hook-btn-${idx}`}
                    onClick={() => copyToClipboard(`hook-${idx}`, h.hook)}
                    className="w-full mt-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedKey === `hook-${idx}` ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-mono">Nusxalandi</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>NUSXA OLISH</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. SEO Description with Timestamps */}
        <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>SEO-Optimallashtirilgan Video Tavsifi (Timestamps & CTAs)</span>
            </h3>

            <button
              id="copy-desc-btn"
              onClick={() => copyToClipboard("description", seoData.description)}
              className="px-3 py-1.5 rounded bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedKey === "description" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-mono">Nusxalandi</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>TAVSIFDAN NUSXA OLISH</span>
                </>
              )}
            </button>
          </div>

          <div className="p-4 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 font-mono whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
            {seoData.description}
          </div>
        </div>

        {/* 4. Tags, Keywords & Hashtags Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Tags */}
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-red-400" />
                  <span>YouTube Teglar (Tags)</span>
                </h4>
              </div>
              <p className="text-xs text-zinc-300 font-mono leading-relaxed bg-zinc-900 p-3 rounded border border-zinc-800 line-clamp-4">
                {seoData.tags}
              </p>
            </div>
            <button
              id="copy-tags-btn"
              onClick={() => copyToClipboard("tags", seoData.tags)}
              className="w-full py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              {copiedKey === "tags" ? (
                <span className="text-emerald-400 font-mono">Nusxalandi</span>
              ) : (
                <span>TEGLARNI KO‘CHIRISH</span>
              )}
            </button>
          </div>

          {/* Keywords */}
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span>Kalit So‘zlar (Keywords)</span>
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                {seoData.keywords?.map((kw, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
            <button
              id="copy-keywords-btn"
              onClick={() => copyToClipboard("keywords", seoData.keywords?.join(", ") || "")}
              className="w-full py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              {copiedKey === "keywords" ? (
                <span className="text-emerald-400 font-mono">Nusxalandi</span>
              ) : (
                <span>KALIT SO‘ZLARNI KO‘CHIRISH</span>
              )}
            </button>
          </div>

          {/* Hashtags */}
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-xs text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-blue-400" />
                  <span>Hashtaglar (#Tags)</span>
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                {seoData.hashtags?.map((ht, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-blue-400 font-mono"
                  >
                    {ht}
                  </span>
                ))}
              </div>
            </div>
            <button
              id="copy-hashtags-btn"
              onClick={() => copyToClipboard("hashtags", seoData.hashtags?.join(" ") || "")}
              className="w-full py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              {copiedKey === "hashtags" ? (
                <span className="text-emerald-400 font-mono">Nusxalandi</span>
              ) : (
                <span>HASHTAGLARNI KO‘CHIRISH</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
