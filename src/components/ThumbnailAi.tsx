import React, { useState } from "react";
import {
  Image as ImageIcon,
  Sparkles,
  Palette,
  Download,
  Eye,
  Smile,
  Zap,
  Copy,
  Check,
  Flame,
  RefreshCw,
  Wand2,
} from "lucide-react";
import confetti from "canvas-confetti";
import { ThumbnailConcept } from "../types";
import { safeFetchJson } from "../utils/api";

export const ThumbnailAi: React.FC = () => {
  const [topic, setTopic] = useState("I Spent 100 Hours in VR Minecraft");
  const [targetEmotion, setTargetEmotion] = useState("Shock / Extreme Curiosity");
  const [creatorStyle, setCreatorStyle] = useState("High-Contrast MrBeast Style");
  const [loading, setLoading] = useState(false);
  const [selectedConceptIndex, setSelectedConceptIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [generatingAiImage, setGeneratingAiImage] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<Record<string, string>>({});

  const [concepts, setConcepts] = useState<ThumbnailConcept[]>([
    {
      id: "thumb-1",
      title: "The Impossible Fortress (Extreme Contrast)",
      textOverlay: "100 HOURS?!",
      composition: "Left 40% high-contrast shocked creator face with glowing rim light. Right 60% massive floating obsidian monolith surrounded by neon lava waterfalls.",
      colorPalette: ["#FF0055", "#00F0FF", "#FFE600", "#0D0D15"],
      facialExpression: "Mouth wide open in total disbelief, eyes dilated, looking directly at viewer.",
      contrastScore: 96,
      abTestIdea: "Test neon cyan text vs hyper-yellow text to measure mobile feed CTR.",
      promptDescription: "Ultra-saturated cinematic Minecraft world with high dynamic range lighting and bold 3D typography.",
    },
    {
      id: "thumb-2",
      title: "The Final Betrayal (Curiosity Gap)",
      textOverlay: "HE DID WHAT?!",
      composition: "Split diagonal layout. Foreground creator holding a pixelated glowing sword, background shadowy figure opening a mystery vault.",
      colorPalette: ["#9900FF", "#00FF66", "#FF3366", "#12121A"],
      facialExpression: "Intense suspenseful stare with raised eyebrow and slight smirk.",
      contrastScore: 92,
      abTestIdea: "A/B test with a bright red arrow pointing to the mystery vault.",
      promptDescription: "Deep purple ambiance with sharp emerald accent lighting and high readability text.",
    },
    {
      id: "thumb-3",
      title: "Zero to Legend (Progressive Evolution)",
      textOverlay: "DAY 1 vs DAY 100",
      composition: "Left side gloomy dirt hut with wooden pickaxe; Right side glistening diamond citadel with dragon flying overhead.",
      colorPalette: ["#0066FF", "#FFCC00", "#FF4444", "#0A0E17"],
      facialExpression: "Split face: Exhausted/sweating on Day 1 side, triumphant roaring on Day 100 side.",
      contrastScore: 90,
      abTestIdea: "Test adding a gold crown icon over the Day 100 avatar.",
      promptDescription: "High-contrast story transformation thumbnail with complementary split lighting.",
    },
  ]);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await safeFetchJson<any>("/api/thumbnails", {
        method: "POST",
        body: JSON.stringify({
          topic,
          niche: targetEmotion,
          style: creatorStyle,
        }),
      });

      const data = res.data || {};
      if (!res.ok) {
        if (data.isLimit || res.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || res.status === 503) {
          setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "Muqova konsepsiyalarini yaratishda xatolik.");
        }
        return;
      }

      if (data.concepts && Array.isArray(data.concepts)) {
        setConcepts(data.concepts);
        setSelectedConceptIndex(0);
      }
    } catch {
      setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  // Generate Image from Scratch using AI (Imagen endpoint)
  const handleGenerateAiImage = async (concept: ThumbnailConcept) => {
    setGeneratingAiImage(true);
    try {
      const prompt = `Professional 16:9 YouTube thumbnail created from scratch for ${topic}. Composition: ${concept.composition}. Style: ${creatorStyle}. Text on thumbnail: ${concept.textOverlay}. Volumetric lighting, 8k resolution, ultra-crisp subject, dramatic depth of field, no watermark --ar 16:9`;

      const res = await safeFetchJson<{ imageUrl?: string; success: boolean }>("/api/generate-thumbnail-image", {
        method: "POST",
        body: JSON.stringify({
          prompt,
          subject: topic,
          style: creatorStyle,
        }),
      });

      if (res.ok && res.data?.imageUrl) {
        setGeneratedImages((prev) => ({ ...prev, [concept.id]: res.data!.imageUrl! }));
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      }
    } catch (err) {
      console.warn("AI Image generation notice:", err);
    } finally {
      setGeneratingAiImage(false);
    }
  };

  // Download Mockup or Generated Image from Canvas
  const handleDownloadThumbnailMockup = (concept: ThumbnailConcept) => {
    const customImg = generatedImages[concept.id];
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const exportCanvas = () => {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `YouTube_Thumbnail_${concept.title.replace(/[^a-z0-9]/gi, "_")}.png`;
      a.click();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    };

    if (customImg) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, 1280, 720);
        exportCanvas();
      };
      img.src = customImg;
      return;
    }

    // Draw Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
    const colors = concept.colorPalette || ["#1e293b", "#0f172a", "#ef4444"];
    gradient.addColorStop(0, colors[0] || "#ef4444");
    gradient.addColorStop(0.5, colors[1] || "#0f172a");
    gradient.addColorStop(1, colors[colors.length - 1] || "#000000");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1280, 720);

    // Subtle Grid pattern
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 2;
    for (let x = 0; x < 1280; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }

    // High Contrast Text Overlay
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 96px sans-serif";

    // Text Shadow / Stroke
    ctx.lineWidth = 18;
    ctx.strokeStyle = "#000000";
    ctx.strokeText(concept.textOverlay.toUpperCase(), 640, 360);

    // Text Fill (Yellow or White)
    ctx.fillStyle = colors[2] || "#FFE600";
    ctx.fillText(concept.textOverlay.toUpperCase(), 640, 360);

    // Composition Note at bottom
    ctx.font = "bold 24px sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fillText(`YOUTUBE AI CONCEPT: ${concept.title}`, 640, 660);

    exportCanvas();
  };

  const copyPrompt = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const activeConcept = concepts[selectedConceptIndex] || concepts[0];
  const activeGeneratedImg = activeConcept ? generatedImages[activeConcept.id] : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-red-500" />
            <h2 className="text-base font-bold text-white tracking-tight">
              AI Muqova (Thumbnail) Psixologiyasi va Dizayn Dvigateli
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Yuqori CTR muqovalar uchun maksimal 3 so‘zli kuchli matnlar, kompozitsiya xaritasi va ranglar sxemasi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
            100% NEW THUMBNAILS
          </span>
          <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-bold">
            16:9 HD RESOLUTION
          </span>
        </div>
      </div>

      {/* Generator Controls */}
      <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Video Mavzusi yoki Asosiy Voqea
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Masalan: Sahroda 24 soat omon qolish sinovi"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Maqsadli Emotsiya</label>
            <select
              value={targetEmotion}
              onChange={(e) => setTargetEmotion(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3.5 py-2 text-xs text-white outline-none focus:border-red-500"
            >
              <option value="Shock / Extreme Curiosity">Hayrat va Shok (Shock & Disbelief) 😱</option>
              <option value="Curiosity Gap / Mystery">Sirli Qiziqish (Curiosity Gap) 🤫</option>
              <option value="Triumph / Transformation">G‘alaba va Transformatsiya (Triumph) 🏆</option>
              <option value="Danger / High Stakes">Xavf va Shoshilinchlik (Danger) 🚨</option>
              <option value="Humor / Ridiculous">Kulgi va Kutilmagan holat (Humor) 😂</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">Vizual Stil / Muallif Uslubi</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              "High-Contrast MrBeast Style",
              "Dark & Moody Documentary (Magnates)",
              "Clean Minimalist (Apple/Ali Abdaal)",
              "Hyper-Vibrant Gaming (Neon/Minecraft)",
            ].map((st) => (
              <button
                key={st}
                onClick={() => setCreatorStyle(st)}
                className={`p-2 rounded border text-xs font-semibold text-left transition-all cursor-pointer ${
                  creatorStyle === st
                    ? "bg-red-600/10 border-red-500 text-white"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <button
          id="generate-thumbnails-btn"
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className="w-full py-2.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-red-900/20 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Muqova kompozitsiyalari va matnlar loyihalanmoqda...</span>
            </>
          ) : (
            <>
              <Flame className="w-4 h-4" />
              <span>YUQORI CTR MUQOVA KONSEPSIYALARINI YARATISH</span>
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

      {/* Concept Inspector & Visual Showcase */}
      {activeConcept && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Concept List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-bold text-xs text-zinc-400 uppercase font-mono tracking-wider">
              Yaratilgan Konsepsiyalar ({concepts.length})
            </h3>

            {concepts.map((c, idx) => (
              <div
                key={c.id || idx}
                onClick={() => setSelectedConceptIndex(idx)}
                className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                  selectedConceptIndex === idx
                    ? "bg-zinc-900 border-red-500 shadow-lg shadow-red-500/10"
                    : "bg-[#0E0E10] border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/10 text-red-400 font-bold font-mono">
                    Konsepsiya #{idx + 1}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    {c.contrastScore}/100 Kontrast
                  </span>
                </div>
                <h4 className="font-bold text-xs sm:text-sm text-white">{c.title}</h4>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-black text-amber-400 font-mono font-black tracking-wider">
                    "{c.textOverlay}"
                  </span>
                  <div className="flex gap-1">
                    {c.colorPalette?.map((col, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 rounded-full border border-black/40"
                        style={{ backgroundColor: col }}
                      ></span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Active Concept Deep-Dive & Preview (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Visual Mockup Card */}
            <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span>Vizual Namuna (1280x720 16:9)</span>
                </h4>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleGenerateAiImage(activeConcept)}
                    disabled={generatingAiImage}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Wand2 className={`w-3.5 h-3.5 text-amber-400 ${generatingAiImage ? "animate-spin" : ""}`} />
                    <span>{generatingAiImage ? "AI Chizmoqda..." : "AI Rasm Generatsiyasi"}</span>
                  </button>

                  <button
                    id="download-thumbnail-card-btn"
                    onClick={() => handleDownloadThumbnailMockup(activeConcept)}
                    className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-600/30 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG YUKLAB OLISH</span>
                  </button>
                </div>
              </div>

              {/* Simulated Thumbnail Card */}
              {activeGeneratedImg ? (
                <div className="relative aspect-video rounded overflow-hidden shadow-2xl border border-zinc-700 bg-black">
                  <img
                    src={activeGeneratedImg}
                    alt="AI Generated Thumbnail"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-emerald-400 font-bold border border-emerald-500/30">
                    IMAGEN 3 AI GENERATED
                  </div>
                </div>
              ) : (
                <div
                  className="relative aspect-video rounded overflow-hidden shadow-2xl p-6 flex flex-col justify-between border border-zinc-700"
                  style={{
                    background: `linear-gradient(135deg, ${
                      activeConcept.colorPalette?.[0] || "#b91c1c"
                    }, ${activeConcept.colorPalette?.[1] || "#0f172a"}, #000000)`,
                  }}
                >
                  {/* Visual badge top left */}
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[10px] font-mono text-white border border-white/20">
                      KONTRAST: {activeConcept.contrastScore}/100
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-600 text-[10px] font-bold text-white uppercase tracking-wider font-mono">
                      {targetEmotion}
                    </span>
                  </div>

                  {/* Big High-Impact Text Center */}
                  <div className="text-center my-auto py-4">
                    <h2
                      className="text-3xl sm:text-5xl font-black tracking-tighter drop-shadow-[0_8px_8px_rgba(0,0,0,0.9)] font-mono"
                      style={{
                        color: activeConcept.colorPalette?.[2] || "#FFE600",
                        WebkitTextStroke: "2.5px black",
                      }}
                    >
                      {activeConcept.textOverlay}
                    </h2>
                  </div>

                  {/* Visual composition summary overlay bottom */}
                  <div className="p-2.5 rounded bg-black/80 backdrop-blur-xs text-[11px] text-zinc-200 border border-white/10 line-clamp-2">
                    <strong className="text-white">Kompozitsiya: </strong>
                    {activeConcept.composition}
                  </div>
                </div>
              )}

              {/* Breakdown Details */}
              <div className="space-y-3 pt-2 text-xs">
                {/* Facial Expression */}
                <div className="p-3.5 rounded bg-zinc-900 border border-zinc-800 flex items-start gap-3">
                  <Smile className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white font-mono">Yuz ifodasi va nigoh:</span>
                    <p className="text-zinc-300 mt-0.5">{activeConcept.facialExpression}</p>
                  </div>
                </div>

                {/* A/B Test Suggestion */}
                <div className="p-3.5 rounded bg-emerald-950/20 border border-emerald-500/20 flex items-start gap-3 text-emerald-200">
                  <Zap className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-emerald-300 font-mono">A/B Test Strategiyasi:</span>
                    <p className="text-xs text-emerald-200/90 mt-0.5">{activeConcept.abTestIdea}</p>
                  </div>
                </div>

                {/* Midjourney / Image Gen Prompt */}
                <div className="p-3.5 rounded bg-zinc-900 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-[11px] font-mono">
                      AI Image Prompter Tavsifi (English):
                    </span>
                    <button
                      onClick={() =>
                        copyPrompt(selectedConceptIndex, activeConcept.promptDescription)
                      }
                      className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1 cursor-pointer font-mono"
                    >
                      {copiedIndex === selectedConceptIndex ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Nusxalandi</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Promptdan nusxa</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-zinc-400 font-mono text-[11px]">
                    {activeConcept.promptDescription}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
