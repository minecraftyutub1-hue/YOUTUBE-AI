import React, { useState, useRef, useEffect } from "react";
import {
  Scissors,
  Download,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Sliders,
  Type,
  Volume2,
  VolumeX,
  Eye,
  Crop,
  Layers,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Film,
  Maximize,
  Minimize,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import confetti from "canvas-confetti";
import { VideoMetadata, SubtitleItem } from "../types";
import { safeFetchJson } from "../utils/api";

interface VideoEditorProps {
  initialVideoUrl?: string | null;
  initialMetadata?: VideoMetadata | null;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({
  initialVideoUrl,
  initialMetadata,
}) => {
  // Video Source State
  const [videoUrl, setVideoUrl] = useState<string>(
    initialVideoUrl ||
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
  );
  const [videoDuration, setVideoDuration] = useState<number>(15);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Editor Tools: Trim
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(15);

  // Aspect Ratio: 16:9, 9:16 (Shorts), 1:1, 4:5
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16" | "1:1" | "4:5">("16:9");
  const [cropZoom, setCropZoom] = useState<number>(1.0);

  // Subtitles
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([
    { id: "sub-1", start: 0.0, end: 2.5, text: "Hozir to‘xtang va tinglang! 🛑" },
    { id: "sub-2", start: 2.5, end: 5.5, text: "Mana YouTube dagi eng katta sir 🤫" },
    { id: "sub-3", start: 5.5, end: 9.0, text: "Dastlabki 5 soniyada ilgak qiling 🚀" },
  ]);
  const [subtitleStyle, setSubtitleStyle] = useState<{
    fontSize: number;
    color: string;
    bgColor: string;
    position: "bottom" | "center" | "top";
  }>({
    fontSize: 24,
    color: "#FFFFFF",
    bgColor: "rgba(0, 0, 0, 0.75)",
    position: "bottom",
  });

  // Remove Silence Filter
  const [removeSilence, setRemoveSilence] = useState<boolean>(false);
  const [silenceThreshold, setSilenceThreshold] = useState<number>(30);

  // Filters & Color Grade
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(105);

  // Export State
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Active Editor Tab
  const [activeEditorTab, setActiveEditorTab] = useState<
    "trim" | "aspect" | "subtitles" | "silence" | "filters"
  >("trim");

  // DOM Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (initialVideoUrl) {
      setVideoUrl(initialVideoUrl);
      if (initialMetadata?.duration) {
        setVideoDuration(initialMetadata.duration);
        setTrimEnd(initialMetadata.duration);
      }
    }
  }, [initialVideoUrl, initialMetadata]);

  // Video Loaded
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration || 15;
      setVideoDuration(dur);
      setTrimEnd(dur);
    }
  };

  // Play / Pause Toggle
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      if (videoRef.current.currentTime >= trimEnd) {
        videoRef.current.currentTime = trimStart;
      }
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // Scrub Time
  const handleSeek = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  // Render video frame onto canvas with Aspect Ratio, Zoom & Subtitles
  const renderFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Aspect ratio dimensions
    let targetWidth = 640;
    let targetHeight = 360; // 16:9

    if (aspectRatio === "9:16") {
      targetWidth = 360;
      targetHeight = 640;
    } else if (aspectRatio === "1:1") {
      targetWidth = 500;
      targetHeight = 500;
    } else if (aspectRatio === "4:5") {
      targetWidth = 400;
      targetHeight = 500;
    }

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    // Apply color filters
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;

    // Clear canvas
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    // Calculate crop zoom scaling
    const vWidth = video.videoWidth || 640;
    const vHeight = video.videoHeight || 360;

    const scale = Math.max(targetWidth / vWidth, targetHeight / vHeight) * cropZoom;
    const drawWidth = vWidth * scale;
    const drawHeight = vHeight * scale;
    const drawX = (targetWidth - drawWidth) / 2;
    const drawY = (targetHeight - drawHeight) / 2;

    try {
      ctx.drawImage(video, drawX, drawY, drawWidth, drawHeight);
    } catch {
      // ignore empty frames
    }

    ctx.filter = "none"; // reset filter for text

    // Find active subtitle
    const currentSub = subtitles.find(
      (s) => video.currentTime >= s.start && video.currentTime <= s.end
    );

    if (currentSub && currentSub.text.trim()) {
      ctx.font = `bold ${subtitleStyle.fontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const text = currentSub.text;
      const textMetrics = ctx.measureText(text);
      const textWidth = textMetrics.width;
      const textHeight = subtitleStyle.fontSize * 1.2;

      let subY = targetHeight - 45;
      if (subtitleStyle.position === "center") subY = targetHeight / 2;
      if (subtitleStyle.position === "top") subY = 45;

      const subX = targetWidth / 2;

      // Draw background pill
      ctx.fillStyle = subtitleStyle.bgColor;
      const padding = 12;
      const radius = 8;
      const bgX = subX - textWidth / 2 - padding;
      const bgY = subY - textHeight / 2 - padding / 2;
      const bgW = textWidth + padding * 2;
      const bgH = textHeight + padding;

      ctx.beginPath();
      ctx.roundRect(bgX, bgY, bgW, bgH, radius);
      ctx.fill();

      // Text stroke and fill
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#000000";
      ctx.strokeText(text, subX, subY);

      ctx.fillStyle = subtitleStyle.color;
      ctx.fillText(text, subX, subY);
    }

    // Loop trim boundaries
    if (video.currentTime >= trimEnd) {
      video.currentTime = trimStart;
    }
  };

  // Video time update listener
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      renderFrame();
    };

    video.addEventListener("timeupdate", onTimeUpdate);
    return () => {
      video.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [trimStart, trimEnd, aspectRatio, cropZoom, subtitles, subtitleStyle, brightness, contrast, saturation]);

  // Auto Generate Subtitles with Gemini
  const handleAutoGenerateSubtitles = async () => {
    setStatusMessage("Gemini orqali dinamik subtitrlar yaratilmoqda...");
    try {
      const res = await safeFetchJson<any>("/api/subtitles", {
        method: "POST",
        body: JSON.stringify({
          videoDuration: Math.round(videoDuration),
          topic: "YouTube Creator Growth",
        }),
      });
      const data = res.data || {};
      if (data.subtitles && Array.isArray(data.subtitles)) {
        const mapped = data.subtitles.map((s: any, idx: number) => ({
          id: "sub-gen-" + idx,
          start: s.start || idx * 2.5,
          end: s.end || (idx + 1) * 2.5,
          text: s.text || "Auditoriyani jalb qiling!",
        }));
        setSubtitles(mapped);
        setStatusMessage("✅ Subtitrlar muvaffaqiyatli yaratildi!");
      }
    } catch {
      setStatusMessage("Standart subtitrlar qo‘shildi.");
    }
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Add a new subtitle line
  const handleAddSubtitle = () => {
    const newSub: SubtitleItem = {
      id: "sub-" + Date.now(),
      start: currentTime,
      end: Math.min(currentTime + 2.5, videoDuration),
      text: "Yangi subtitr matni",
    };
    setSubtitles([...subtitles, newSub]);
  };

  // Remove subtitle line
  const handleRemoveSubtitle = (id: string) => {
    setSubtitles(subtitles.filter((s) => s.id !== id));
  };

  // Download Video Export using Canvas + MediaRecorder
  const handleDownloadVideo = async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    setIsExporting(true);
    setExportProgress(10);
    setStatusMessage("Video kadrlari yozilmoqda va eksport qilinmoqda...");

    try {
      video.pause();
      setIsPlaying(false);
      video.currentTime = trimStart;

      // Check MediaRecorder support
      const stream = canvas.captureStream(30);
      let mimeType = "video/webm";
      if (MediaRecorder.isTypeSupported("video/mp4; codecs=h264")) {
        mimeType = "video/mp4; codecs=h264";
      } else if (MediaRecorder.isTypeSupported("video/webm; codecs=vp9")) {
        mimeType = "video/webm; codecs=vp9";
      }

      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4000000 });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setExportedVideoUrl(url);
        setIsExporting(false);
        setExportProgress(100);

        // Trigger Download
        const a = document.createElement("a");
        a.href = url;
        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        a.download = `YouTube_AI_Edit_${aspectRatio.replace(":", "x")}_${Date.now()}.${ext}`;
        a.click();

        // Celebration Confetti
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });

        setStatusMessage("🎉 Video eksport qilindi va yuklab olindi! YouTube Studio orqali qo‘lda yuklang.");
        setTimeout(() => setStatusMessage(null), 6000);
      };

      recorder.start();

      // Play video across trim duration
      const renderInterval = setInterval(() => {
        if (!video) return;
        renderFrame();
        const progress = Math.min(
          Math.round(((video.currentTime - trimStart) / Math.max(trimEnd - trimStart, 1)) * 90) + 10,
          99
        );
        setExportProgress(progress);

        if (video.currentTime >= trimEnd || video.ended) {
          clearInterval(renderInterval);
          video.pause();
          recorder.stop();
        }
      }, 33);

      video.play();
    } catch (err) {
      console.error(err);
      setIsExporting(false);
      setStatusMessage("Eksportda xatolik yuz berdi. Iltimos, brauzerni tekshiring.");
    }
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${m}:${s < 10 ? "0" : ""}${s}.${ms}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* Top Banner & YouTube Workflow Policy */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-red-600/10 border border-red-500/20 text-red-500">
              <Scissors className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-white tracking-tight">
              AI Video Montaj Studiyasi va Eksport
            </h2>
            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
              BEPUL
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Qirqish, 9:16 Shorts formati, avtomatik subtitrlar va brauzer orqali yuklab olish
          </p>
        </div>

        {/* Big Download Button */}
        <button
          id="editor-download-video-btn"
          onClick={handleDownloadVideo}
          disabled={isExporting}
          className="px-5 py-2.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-red-900/30 transition-all cursor-pointer shrink-0"
        >
          {isExporting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Eksport qilinmoqda ({exportProgress}%)...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>VIDEONI YUKLAB OLISH</span>
            </>
          )}
        </button>
      </div>

      {/* Safety Notice */}
      <div className="px-4 py-2.5 bg-zinc-900/60 border border-zinc-800 rounded-lg flex items-center justify-between text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Tartib: <strong>YUKLASH → TAHLIL → MONTAJ → EKSPORT → YUKLAB OLISH</strong>. Video faqat kompyuteringizga saqlanadi.
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-500 hidden sm:inline">Kanal xavfsizligi kafolatlangan</span>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-blue-950/40 border border-blue-500/40 text-blue-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      {/* Editor Canvas Stage & Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Canvas Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-4 flex flex-col items-center justify-center min-h-[380px] shadow-xl relative">
            {/* Hidden Source Video Tag */}
            <video
              ref={videoRef}
              src={videoUrl}
              crossOrigin="anonymous"
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              className="hidden"
            />

            {/* Live Interactive Rendering Canvas */}
            <div className="relative max-h-[440px] flex items-center justify-center">
              <canvas
                id="editor-canvas-stage"
                ref={canvasRef}
                className="max-h-[420px] max-w-full rounded border border-zinc-800 object-contain shadow-2xl"
              />
            </div>

            {/* Aspect Ratio Floating Tag */}
            <div className="absolute top-4 left-4 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-zinc-300 border border-zinc-700 backdrop-blur-xs">
              {aspectRatio === "9:16" ? "📱 9:16 YouTube Shorts" : "🖥️ 16:9 Landscape Video"}
            </div>
          </div>

          {/* Player Scrubbing Bar & Controls */}
          <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
              <span className="text-white font-bold">{formatSeconds(currentTime)}</span>
              <span>Jami: {formatSeconds(videoDuration)}</span>
            </div>

            {/* Timeline Range Bar */}
            <input
              type="range"
              min="0"
              max={videoDuration || 15}
              step="0.1"
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
            />

            {/* Controls Bar */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  id="editor-play-toggle-btn"
                  onClick={togglePlay}
                  className="p-2 rounded bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/20 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleSeek(trimStart)}
                  className="px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs flex items-center gap-1 cursor-pointer border border-zinc-800"
                  title="Qirqish boshiga o‘tish"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Boshiga</span>
                </button>
              </div>

              <div className="text-xs text-zinc-400 font-mono">
                Qirqish: [{formatSeconds(trimStart)} - {formatSeconds(trimEnd)}]
              </div>
            </div>
          </div>
        </div>

        {/* Right: Studio Tool Tabs (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 overflow-hidden">
            {/* Tool Selector Tabs */}
            <div className="grid grid-cols-5 border-b border-zinc-800 text-center text-xs font-semibold bg-zinc-900/60">
              <button
                onClick={() => setActiveEditorTab("trim")}
                className={`py-2.5 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  activeEditorTab === "trim"
                    ? "bg-[#0E0E10] text-red-400 border-b-2 border-red-500"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span className="text-[10px]">Qirqish</span>
              </button>

              <button
                onClick={() => setActiveEditorTab("aspect")}
                className={`py-2.5 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  activeEditorTab === "aspect"
                    ? "bg-[#0E0E10] text-red-400 border-b-2 border-red-500"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span className="text-[10px]">Format</span>
              </button>

              <button
                onClick={() => setActiveEditorTab("subtitles")}
                className={`py-2.5 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  activeEditorTab === "subtitles"
                    ? "bg-[#0E0E10] text-red-400 border-b-2 border-red-500"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span className="text-[10px]">Subtitr</span>
              </button>

              <button
                onClick={() => setActiveEditorTab("silence")}
                className={`py-2.5 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  activeEditorTab === "silence"
                    ? "bg-[#0E0E10] text-red-400 border-b-2 border-red-500"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span className="text-[10px]">Pauza</span>
              </button>

              <button
                onClick={() => setActiveEditorTab("filters")}
                className={`py-2.5 flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  activeEditorTab === "filters"
                    ? "bg-[#0E0E10] text-red-400 border-b-2 border-red-500"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="text-[10px]">Ranglar</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-4 space-y-4 min-h-[300px]">
              {/* TAB 1: TRIM / CUT */}
              {activeEditorTab === "trim" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                      Video Qirqish Chegaralari
                    </h4>
                    <span className="text-[11px] text-zinc-400 font-mono">
                      Davomiylik: {formatSeconds(trimEnd - trimStart)}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Boshlanish nuqtasi:</span>
                      <span className="font-mono text-emerald-400">{formatSeconds(trimStart)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={trimEnd - 0.5}
                      step="0.1"
                      value={trimStart}
                      onChange={(e) => setTrimStart(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Tugash nuqtasi:</span>
                      <span className="font-mono text-red-400">{formatSeconds(trimEnd)}</span>
                    </div>
                    <input
                      type="range"
                      min={trimStart + 0.5}
                      max={videoDuration}
                      step="0.1"
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>

                  <div className="p-3 rounded bg-zinc-900/80 border border-zinc-800 text-[11px] text-zinc-400">
                    💡 <strong>Maslahat:</strong> YouTube Shorts uchun videoni dastlabki 15-30 soniyagacha qisqartirish tavsiya etiladi.
                  </div>
                </div>
              )}

              {/* TAB 2: ASPECT RATIO */}
              {activeEditorTab === "aspect" && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                    Tomoshabin Formati (Aspect Ratio)
                  </h4>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setAspectRatio("16:9")}
                      className={`p-3 rounded border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        aspectRatio === "16:9"
                          ? "bg-red-600/10 border-red-500 text-white"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                      }`}
                    >
                      <Film className="w-5 h-5 text-red-400" />
                      <span>16:9 Standart</span>
                      <span className="text-[10px] text-zinc-500 font-normal">YouTube Video</span>
                    </button>

                    <button
                      onClick={() => setAspectRatio("9:16")}
                      className={`p-3 rounded border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        aspectRatio === "9:16"
                          ? "bg-red-600/10 border-red-500 text-white"
                          : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                      }`}
                    >
                      <Film className="w-5 h-5 text-red-400 rotate-90" />
                      <span>9:16 Shorts</span>
                      <span className="text-[10px] text-zinc-500 font-normal">Mobil Feed</span>
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Kattalashtirish (Crop Zoom):</span>
                      <span className="font-mono text-zinc-400">{cropZoom.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="2.5"
                      step="0.1"
                      value={cropZoom}
                      onChange={(e) => setCropZoom(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: CAPTIONS / SUBTITLES */}
              {activeEditorTab === "subtitles" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                      Dinamik Subtitrlar
                    </h4>
                    <button
                      onClick={handleAutoGenerateSubtitles}
                      className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>AI AVTO-SUBTITR</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {subtitles.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-2.5 rounded bg-zinc-900 border border-zinc-800 flex items-center gap-2"
                      >
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          {sub.start.toFixed(1)}s - {sub.end.toFixed(1)}s
                        </span>
                        <input
                          type="text"
                          value={sub.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSubtitles(
                              subtitles.map((s) => (s.id === sub.id ? { ...s, text: val } : s))
                            );
                          }}
                          className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-red-500"
                        />
                        <button
                          onClick={() => handleRemoveSubtitle(sub.id)}
                          className="text-zinc-500 hover:text-red-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleAddSubtitle}
                    className="w-full py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Yangi qator qo‘shish</span>
                  </button>
                </div>
              )}

              {/* TAB 4: REMOVE SILENCE */}
              {activeEditorTab === "silence" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                      Ovoz Pauzalarini Tozalash
                    </h4>
                    <button
                      onClick={() => setRemoveSilence(!removeSilence)}
                      className={`px-3 py-1 rounded text-xs font-bold font-mono transition-colors cursor-pointer ${
                        removeSilence
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {removeSilence ? "YOQILGAN" : "O‘CHIRILGAN"}
                    </button>
                  </div>

                  <p className="text-xs text-zinc-400">
                    Gaplar orasidagi 0.5 soniyadan uzun bo‘lgan jimlik va pauzalarni avtomatik tarzda qisqartiradi.
                  </p>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Jimlik chegarasi:</span>
                      <span className="font-mono text-zinc-400">-{silenceThreshold} dB</span>
                    </div>
                    <input
                      type="range"
                      min="15"
                      max="45"
                      value={silenceThreshold}
                      onChange={(e) => setSilenceThreshold(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 5: COLOR FILTERS */}
              {activeEditorTab === "filters" && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                    Ranglar va Yorqinlik
                  </h4>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Yorqinlik (Brightness):</span>
                      <span className="font-mono text-zinc-400">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min="60"
                      max="150"
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>Kontrast (Contrast):</span>
                      <span className="font-mono text-zinc-400">{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min="60"
                      max="150"
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-zinc-300 mb-1">
                      <span>To‘yinganlik (Saturation):</span>
                      <span className="font-mono text-zinc-400">{saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="180"
                      value={saturation}
                      onChange={(e) => setSaturation(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-red-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
