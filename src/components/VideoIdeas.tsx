import React, { useState } from "react";
import {
  Lightbulb,
  Sparkles,
  Flame,
  Clock,
  Zap,
  Copy,
  Check,
  ChevronRight,
  FileText,
  Target,
  BarChart,
  ArrowRight,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { VideoIdea, ScriptOutline, TabType } from "../types";
import { safeFetchJson } from "../utils/api";

interface VideoIdeasProps {
  setActiveTab: (tab: TabType) => void;
}

export const VideoIdeas: React.FC<VideoIdeasProps> = ({ setActiveTab }) => {
  const [niche, setNiche] = useState("Tech, AI & Productivity");
  const [format, setFormat] = useState<"all" | "shorts" | "longform">("all");
  const [audience, setAudience] = useState("Aspiring Creators & Tech Workers");
  const [loading, setLoading] = useState(false);
  const [selectedIdeaIndex, setSelectedIdeaIndex] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [ideas, setIdeas] = useState<VideoIdea[]>([
    {
      id: "idea-1",
      title: "I Replaced My Entire Workflow with Free AI (7-Day Experiment)",
      format: "Long-form (10-14 mins)",
      viralityScore: 97,
      effort: "Medium",
      targetAudience: "Tech Enthusiasts & Remote Workers",
      hook: "For the next 7 days, I am banned from using manual software. Everything is run by free AI agents.",
      scriptOutline: {
        hook: "Show immediate chaos on Day 1: AI making funny mistakes vs unprecedented speed.",
        intro: "Rules of the challenge, zero dollars spent, 3 primary software categories replaced.",
        mainPoints: [
          "Day 1-2: Replacing email & calendar with autonomous voice bots.",
          "Day 3-4: Generating entire video assets and code scripts in seconds.",
          "Day 5-6: The major disaster when an AI hallucinated an important file.",
          "Day 7: The final productivity calculation (hours saved vs headaches).",
        ],
        climax: "The surprising software that permanently replaced a $50/month paid subscription.",
        callToAction: "Download the free prompt spreadsheet in the description and comment your #1 time-wasting app.",
      },
    },
    {
      id: "idea-2",
      title: "Stop Making These 3 YouTube Shorts Mistakes in 2026",
      format: "Viral Shorts (45s)",
      viralityScore: 94,
      effort: "Low",
      targetAudience: "Aspiring YouTubers & TikTokers",
      hook: "If your Shorts are stuck under 1,000 views, you are making this fatal mistake right at second 3.",
      scriptOutline: {
        hook: "Show screenshot of a flatlined retention graph with big red X.",
        intro: "The 2026 Shorts algorithm only cares about 2 metrics: Viewed vs Swiped Away & Loop Rate.",
        mainPoints: [
          "Mistake 1: Saying 'Hey guys' or having an intro logo animation.",
          "Mistake 2: Bad lighting on your face (viewers swipe within 0.4 seconds).",
          "Mistake 3: Not creating an infinite seamless loop ending.",
        ],
        climax: "Demonstrate a 100% seamless audio loop that tricks viewers into watching twice.",
        callToAction: "Save this Short and subscribe for daily YouTube growth hacks.",
      },
    },
    {
      id: "idea-3",
      title: "How a 19-Year-Old Makes $10,000/Month with 0 Employees (Full Breakdown)",
      format: "Long-form (12-16 mins)",
      viralityScore: 92,
      effort: "High",
      targetAudience: "Gen Z & Side Hustle Seekers",
      hook: "Most people think you need millions of followers to make six figures. This college student proved them all wrong.",
      scriptOutline: {
        hook: "Display verified Stripe dashboard revenue proof and lean setup.",
        intro: "Introduce the creator and their micro-niche service model.",
        mainPoints: [
          "The Offer: Solving one specific painful problem for local business owners.",
          "The Acquisition: Cold outreach strategy using short personalized video audits.",
          "The Automation: How AI handles 80% of client deliverables.",
          "The Unit Economics: Revenue, profit margins, and monthly software expenses ($40/mo total).",
        ],
        climax: "The exact email template that closed a $3,500 recurring retainer.",
        callToAction: "Comment 'BLUEPRINT' for the full case study breakdown and subscribe for more.",
      },
    },
  ]);

  const handleGenerate = async () => {
    if (!niche.trim()) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await safeFetchJson<any>("/api/ideas", {
        method: "POST",
        body: JSON.stringify({
          niche,
          targetAudience: audience,
          format,
        }),
      });

      const data = res.data || {};
      if (!res.ok) {
        if (data.isLimit || res.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || res.status === 503) {
          setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "G‘oyalarni yaratishda xatolik.");
        }
        return;
      }

      if (data.ideas && Array.isArray(data.ideas)) {
        setIdeas(data.ideas);
        setSelectedIdeaIndex(0);
      }
    } catch {
      setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const activeIdea = ideas[selectedIdeaIndex] || ideas[0];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Viral Video G‘oyalari va Ssenariy Arxitektori
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Algoritm tomonidan tasdiqlangan video g‘oyalar, virallik darajasi va 5 bosqichli to‘liq ssenariy strukturasi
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

      {/* Inputs Form */}
      <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Kanal Yo‘nalishi / Niche
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Masalan: Moliya, Gaming, IT, Fitnes"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Maqsadli Auditoriya
            </label>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Masalan: Yangi boshlovchilar, Talabalar, Dasturchilar"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Video Formati</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as any)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            >
              <option value="all">Aralash (Shorts + Katta Videolar)</option>
              <option value="shorts">YouTube Shorts (9:16 format &lt; 60 soniya)</option>
              <option value="longform">Katta Tahliliy Videolar (8-20 daqiqa)</option>
            </select>
          </div>
        </div>

        <button
          id="generate-ideas-btn"
          onClick={handleGenerate}
          disabled={loading || !niche.trim()}
          className="w-full py-2.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-red-900/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>10 ta viral g‘oya va ssenariy tuzilmalari generatsiya qilinmoqda...</span>
            </>
          ) : (
            <>
              <Flame className="w-4 h-4" />
              <span>10 TA VIRAL VIDEO G‘OYASINI YARATISH</span>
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

      {/* Ideas Showcase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Ideas List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="font-bold text-xs text-zinc-400 uppercase font-mono tracking-wider">
            Yaratilgan G‘oyalar ({ideas.length})
          </h3>

          {ideas.map((idea, idx) => (
            <div
              key={idea.id || idx}
              onClick={() => setSelectedIdeaIndex(idx)}
              className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                selectedIdeaIndex === idx
                  ? "bg-zinc-900 border-red-500 shadow-lg shadow-red-500/10"
                  : "bg-[#0E0E10] border-zinc-800 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-medium font-mono">
                  {idea.format}
                </span>
                <span
                  className={`text-xs font-mono font-bold ${
                    idea.viralityScore >= 90
                      ? "text-emerald-400"
                      : idea.viralityScore >= 80
                      ? "text-amber-400"
                      : "text-zinc-300"
                  }`}
                >
                  🔥 {idea.viralityScore}/100 Virallik
                </span>
              </div>
              <h4 className="font-bold text-xs sm:text-sm text-white leading-snug">{idea.title}</h4>
              <div className="flex items-center gap-3 mt-2 text-[11px] text-zinc-400">
                <span>Murakkablik: <strong className="text-zinc-200">{idea.effort}</strong></span>
                <span>•</span>
                <span className="truncate">{idea.targetAudience}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Selected Idea Script Breakdown (7 cols) */}
        {activeIdea && (
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-red-400 font-bold uppercase">
                    {activeIdea.format} Ssenariy Rejasi
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold font-mono">
                    Virallik: {activeIdea.viralityScore}/100
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-1.5 leading-snug">
                  {activeIdea.title}
                </h3>
              </div>

              {/* Hook Box */}
              <div className="p-3.5 rounded bg-zinc-900 border border-zinc-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 font-mono">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Dastlabki 5 Soniya Ilgagi (Hook)</span>
                  </span>
                  <button
                    onClick={() => copyText("hook", activeIdea.hook || "")}
                    className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1 cursor-pointer font-mono"
                  >
                    {copiedKey === "hook" ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Nusxalandi</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Nusxa olish</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-white italic font-medium">"{activeIdea.hook}"</p>
              </div>

              {/* 4-Part Script Outline */}
              {activeIdea.scriptOutline ? (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-blue-400" />
                      <span>5 Bosqichli Ssenariy Arxitekturasi</span>
                    </h4>

                    <button
                      id="copy-full-script-btn"
                      onClick={() => {
                        const full = `TITLE: ${activeIdea.title}\n\nHOOK:\n${activeIdea.scriptOutline?.hook}\n\nINTRO:\n${activeIdea.scriptOutline?.intro}\n\nKEY STORY POINTS:\n${activeIdea.scriptOutline?.mainPoints?.join("\n")}\n\nCLIMAX:\n${activeIdea.scriptOutline?.climax}\n\nCALL TO ACTION:\n${activeIdea.scriptOutline?.callToAction}`;
                        copyText("full-script", full);
                      }}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold flex items-center gap-1 cursor-pointer font-mono"
                    >
                      {copiedKey === "full-script" ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Nusxalandi!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>SSENARIYDAN NUSXA</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded bg-zinc-900 border border-zinc-800">
                      <strong className="text-red-400 block text-[11px] mb-0.5 font-mono">
                        1. Vizual Ilgak & Qiziqish (Hook):
                      </strong>
                      <p className="text-zinc-300">{activeIdea.scriptOutline.hook}</p>
                    </div>

                    <div className="p-3 rounded bg-zinc-900 border border-zinc-800">
                      <strong className="text-blue-400 block text-[11px] mb-0.5 font-mono">
                        2. Muammo & Kirish (Setup & Stakes):
                      </strong>
                      <p className="text-zinc-300">{activeIdea.scriptOutline.intro}</p>
                    </div>

                    <div className="p-3 rounded bg-zinc-900 border border-zinc-800">
                      <strong className="text-amber-400 block text-[11px] mb-0.5 font-mono">
                        3. Asosiy Fikrlar va Voqealar:
                      </strong>
                      <ul className="list-disc list-inside space-y-1 text-zinc-300 mt-1">
                        {activeIdea.scriptOutline.mainPoints?.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded bg-zinc-900 border border-zinc-800">
                      <strong className="text-purple-400 block text-[11px] mb-0.5 font-mono">
                        4. Eng Yuqori Nuqta (Climax & Payoff):
                      </strong>
                      <p className="text-zinc-300">{activeIdea.scriptOutline.climax}</p>
                    </div>

                    <div className="p-3 rounded bg-zinc-900 border border-zinc-800">
                      <strong className="text-emerald-400 block text-[11px] mb-0.5 font-mono">
                        5. Auditoriyani Harakatga Chaqirish (Call To Action):
                      </strong>
                      <p className="text-zinc-300">{activeIdea.scriptOutline.callToAction}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
                  Batafsil ssenariyni ko‘rish uchun boshqa g‘oyani tanlang.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
