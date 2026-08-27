import React, { useState, useRef, useEffect } from "react";
import {
  Upload,
  Sparkles,
  Flame,
  AlertTriangle,
  CheckCircle2,
  Scissors,
  Zap,
  Film,
  RefreshCw,
  Image as ImageIcon,
  Copy,
  Check,
  Download,
  Target,
  FileText,
  Tag,
  Hash,
  Layers,
  Palette,
  Eye,
  Wand2,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  VideoMetadata,
  VideoAnalysisResult,
  RealFrameItem,
  TabType,
} from "../types";
import { safeFetchJson } from "../utils/api";

interface VideoAnalyzerProps {
  setActiveTab: (tab: TabType) => void;
  onSendToEditor?: (videoUrl: string, metadata: VideoMetadata) => void;
}

export const VideoAnalyzer: React.FC<VideoAnalyzerProps> = ({
  setActiveTab,
  onSendToEditor,
}) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [videoTopic, setVideoTopic] = useState("");
  const [targetAudience, setTargetAudience] = useState("Umumiy YouTube Tomoshabinlari");
  const [creatorNotes, setCreatorNotes] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<VideoAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extracted Video Frames used ONLY as Content Reference for AI Understanding
  const [referenceFrames, setReferenceFrames] = useState<RealFrameItem[]>([]);

  // Thumbnail Studio State (Created Completely From Scratch)
  const [selectedStyle, setSelectedStyle] = useState<string>("Cinematic Blockbuster 4K");
  const [customThumbText, setCustomThumbText] = useState<string>("");
  const [includeTextOverlay, setIncludeTextOverlay] = useState<boolean>(true);
  const [thumbTextColor, setThumbTextColor] = useState<string>("#FFE600");
  const [thumbFontSize, setThumbFontSize] = useState<number>(48);
  const [generatingNewThumbnail, setGeneratingNewThumbnail] = useState<boolean>(false);
  const [customGeneratedImage, setCustomGeneratedImage] = useState<string | null>(null);

  // Active Sub-Section Tab
  const [activeResultSection, setActiveResultSection] = useState<
    "overview" | "thumbnail" | "titles" | "seo" | "retention"
  >("thumbnail");

  // Copy status helper
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailCanvasRef = useRef<HTMLCanvasElement>(null);

  // Handle Video File Upload
  const handleFileChange = (file: File) => {
    if (!file || !file.type.startsWith("video/")) {
      setErrorMessage("Iltimos, to‘g‘ri video faylni yuklang (MP4, WebM, MOV).");
      return;
    }

    setErrorMessage(null);
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setReferenceFrames([]);
    setAnalysisResult(null);
    setCustomGeneratedImage(null);

    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2) + " MB";
    setMetadata({
      name: file.name,
      size: sizeInMB,
      duration: 0,
      resolution: "Yuklanmoqda...",
      type: file.type,
      url,
      file,
    });
  };

  // Video Loaded Metadata Handler
  const handleLoadedMetadata = () => {
    if (videoRef.current && metadata) {
      const dur = Math.round(videoRef.current.duration);
      const res = `${videoRef.current.videoWidth} x ${videoRef.current.videoHeight}`;
      setMetadata((prev) => (prev ? { ...prev, duration: dur, resolution: res } : null));
    }
  };

  // Load sample video for testing
  const handleLoadDemoVideo = () => {
    const demoUrl =
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
    setVideoUrl(demoUrl);
    setVideoFile(null);
    setReferenceFrames([]);
    setAnalysisResult(null);
    setCustomGeneratedImage(null);
    setVideoTopic("Dinamik Texnologiya va Gadjetlar Sinovi");
    setTargetAudience("Texnologiya ishqibozlari va geymerlar");
    setCreatorNotes("Dastlabki kadrlar dinamikasi va eng qiziqarli vizual lahzalar.");

    setMetadata({
      name: "ForBiggerBlazes_Sample.mp4",
      size: "14.8 MB",
      duration: 15,
      resolution: "1920 x 1080",
      type: "video/mp4",
      url: demoUrl,
    });
  };

  // Extract frames purely for AI content reference
  const extractFramesForContentReference = async (
    videoSrc: string,
    count = 8
  ): Promise<RealFrameItem[]> => {
    return new Promise((resolve) => {
      const tempVideo = document.createElement("video");
      tempVideo.crossOrigin = "anonymous";
      tempVideo.src = videoSrc;
      tempVideo.muted = true;
      tempVideo.preload = "auto";

      const framesList: RealFrameItem[] = [];
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");

      tempVideo.onloadedmetadata = async () => {
        const totalDuration = tempVideo.duration || 10;
        const timestamps: number[] = [];

        for (let i = 0; i < count; i++) {
          const fraction = (i + 0.5) / count;
          const ts = Math.max(0.2, Math.min(totalDuration - 0.2, fraction * totalDuration));
          timestamps.push(ts);
        }

        for (let i = 0; i < timestamps.length; i++) {
          const time = timestamps[i];
          await new Promise<void>((resSeek) => {
            let seekTimeout: any;

            const onSeeked = () => {
              clearTimeout(seekTimeout);
              tempVideo.removeEventListener("seeked", onSeeked);
              if (ctx) {
                ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
                const mins = Math.floor(time / 60);
                const secs = Math.floor(time % 60);
                const formattedTime = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
                framesList.push({
                  index: i,
                  timestamp: Math.round(time * 10) / 10,
                  formattedTime,
                  dataUrl,
                });
              }
              resSeek();
            };

            tempVideo.addEventListener("seeked", onSeeked);
            tempVideo.currentTime = time;

            seekTimeout = setTimeout(() => {
              tempVideo.removeEventListener("seeked", onSeeked);
              resSeek();
            }, 2000);
          });
        }

        resolve(framesList);
      };

      tempVideo.onerror = () => {
        console.warn("Video load error for reference frame extraction");
        resolve([]);
      };
    });
  };

  // Run Full Video Analysis & Thumbnail Creation From Scratch
  const handleAnalyze = async () => {
    if (!videoUrl && !metadata && !videoTopic) {
      setErrorMessage("Iltimos, video faylni yuklang yoki namuna videoni tanlang.");
      return;
    }

    setAnalyzing(true);
    setErrorMessage(null);
    setAnalysisProgress("Video mazmuni va asosiy qahramon tushunilmoqda...");

    try {
      let frames: RealFrameItem[] = referenceFrames;

      if (videoUrl && frames.length === 0) {
        frames = await extractFramesForContentReference(videoUrl, 8);
        setReferenceFrames(frames);
      }

      setAnalysisProgress("Gemini Vision asosiy obyektni aniqlab, noldan yangi 16:9 muqova yaratmoqda...");

      const response = await safeFetchJson<VideoAnalysisResult>("/api/analyze-video", {
        method: "POST",
        body: JSON.stringify({
          title: metadata?.name || videoTopic || "Nomsiz Video",
          duration: metadata?.duration || 60,
          resolution: metadata?.resolution || "1920x1080",
          fileSize: metadata?.size || "15 MB",
          topic: videoTopic,
          targetAudience,
          videoDetails: creatorNotes,
          frames: frames.map((f) => ({
            index: f.index,
            timestamp: f.timestamp,
            formattedTime: f.formattedTime,
            dataUrl: f.dataUrl,
          })),
        }),
      });

      const data = response.data;

      if (!response.ok || !data) {
        setErrorMessage("Videoni tahlil qilishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.");
        return;
      }

      setAnalysisResult(data);
      setCustomThumbText(data.thumbnail?.text || "UNBELIEVABLE!");
      if (data.thumbnail?.textColor) {
        setThumbTextColor(data.thumbnail.textColor);
      }
      if (data.thumbnail?.generatedImageUrl) {
        setCustomGeneratedImage(data.thumbnail.generatedImageUrl);
      } else {
        setCustomGeneratedImage(null);
      }

      setActiveResultSection("thumbnail");

      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.8 },
        });
      } catch {}
    } catch (err) {
      console.error("Video analyze error:", err);
      setErrorMessage("Video tahlilida xatolik yuz berdi. Iltimos, qaytadan urinib ko‘ring.");
    } finally {
      setAnalyzing(false);
      setAnalysisProgress("");
    }
  };

  // Re-generate a brand new thumbnail from scratch with different cinematic styles
  const handleRegenerateThumbnail = async (styleOverride?: string) => {
    const styleToUse = styleOverride || selectedStyle;
    setGeneratingNewThumbnail(true);

    try {
      const subject = analysisResult?.mainSubject || videoTopic || "Main Hero Subject";
      const prompt = `Professional 16:9 YouTube thumbnail created from scratch for ${subject}. Recreate the main subject in a powerful, visually dominant composition. Style: ${styleToUse}. Volumetric cinematic rim lighting, dramatic depth of field, ultra-crisp subject, high-end 8k resolution, completely clean background without clutter, no watermarks, no text overlay --ar 16:9`;

      const response = await safeFetchJson<{ imageUrl?: string; success: boolean }>("/api/generate-thumbnail-image", {
        method: "POST",
        body: JSON.stringify({
          prompt,
          subject,
          style: styleToUse,
        }),
      });

      if (response.ok && response.data?.imageUrl) {
        setCustomGeneratedImage(response.data.imageUrl);
      } else {
        // Redraw canvas with new style palette and composition
        setCustomGeneratedImage(null);
      }
    } catch (err) {
      console.warn("Regenerate thumbnail notice:", err);
    } finally {
      setGeneratingNewThumbnail(false);
    }
  };

  // Draw 1280x720 Professional 16:9 Thumbnail from scratch onto Canvas
  useEffect(() => {
    if (!thumbnailCanvasRef.current) return;
    const canvas = thumbnailCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 1280;
    canvas.height = 720;

    const renderCompleteThumbnail = () => {
      if (customGeneratedImage) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, 1280, 720);
          drawPostProcessingAndText();
        };
        img.src = customGeneratedImage;
        return;
      }

      // Procedural High-End Cinematic Studio Rendering (100% From Scratch)
      const palette = analysisResult?.thumbnail?.palette || ["#FF0055", "#00F0FF", "#FFE600", "#08090C"];
      const primaryColor = palette[0] || "#FF0055";
      const accentColor = palette[1] || "#00F0FF";
      const highlightColor = palette[2] || "#FFE600";
      const baseDark = palette[3] || "#08090C";

      // 1. Deep Atmospheric Dark Canvas
      const bgGrad = ctx.createRadialGradient(850, 360, 50, 640, 360, 900);
      bgGrad.addColorStop(0, "#181A24");
      bgGrad.addColorStop(0.5, "#0D0E14");
      bgGrad.addColorStop(1, baseDark);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1280, 720);

      // 2. Volumetric Studio Light Cones / Background Depth
      ctx.save();
      ctx.globalAlpha = 0.35;
      const lightBeam = ctx.createLinearGradient(200, 0, 1000, 720);
      lightBeam.addColorStop(0, accentColor);
      lightBeam.addColorStop(0.5, "transparent");
      lightBeam.addColorStop(1, primaryColor);
      ctx.fillStyle = lightBeam;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.restore();

      // 3. Cinematic Depth Particles / Bokeh Orbs in Background
      ctx.save();
      const seedOrbs = [
        { x: 220, y: 180, r: 80, color: primaryColor, alpha: 0.15 },
        { x: 980, y: 220, r: 140, color: accentColor, alpha: 0.2 },
        { x: 1100, y: 560, r: 90, color: highlightColor, alpha: 0.12 },
        { x: 340, y: 580, r: 110, color: primaryColor, alpha: 0.1 },
      ];
      seedOrbs.forEach((orb) => {
        const rad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        rad.addColorStop(0, orb.color);
        rad.addColorStop(1, "transparent");
        ctx.fillStyle = rad;
        ctx.globalAlpha = orb.alpha;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 4. Large Dominant Recreated Hero Subject Focal Area (Right 60% Rule of Thirds)
      ctx.save();
      const heroCenterX = 820;
      const heroCenterY = 380;

      // Glow behind hero subject
      const heroGlow = ctx.createRadialGradient(heroCenterX, heroCenterY, 80, heroCenterX, heroCenterY, 320);
      heroGlow.addColorStop(0, `${accentColor}44`);
      heroGlow.addColorStop(0.6, `${primaryColor}22`);
      heroGlow.addColorStop(1, "transparent");
      ctx.fillStyle = heroGlow;
      ctx.beginPath();
      ctx.arc(heroCenterX, heroCenterY, 320, 0, Math.PI * 2);
      ctx.fill();

      // Dominant Cinematic 3D Geometric Emblem / Hero Subject Focal Shape
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 40;
      ctx.lineWidth = 14;
      ctx.strokeStyle = accentColor;

      // Hero Focal Core
      const heroGrad = ctx.createLinearGradient(heroCenterX - 180, heroCenterY - 200, heroCenterX + 180, heroCenterY + 200);
      heroGrad.addColorStop(0, "#FFFFFF");
      heroGrad.addColorStop(0.3, primaryColor);
      heroGrad.addColorStop(0.7, accentColor);
      heroGrad.addColorStop(1, "#12131A");

      ctx.fillStyle = heroGrad;
      ctx.beginPath();
      // Powerful dynamic polygon shape representing dominant subject
      ctx.moveTo(heroCenterX, heroCenterY - 210);
      ctx.lineTo(heroCenterX + 210, heroCenterY - 60);
      ctx.lineTo(heroCenterX + 170, heroCenterY + 190);
      ctx.lineTo(heroCenterX - 170, heroCenterY + 190);
      ctx.lineTo(heroCenterX - 210, heroCenterY - 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // High-Contrast Sharp Rim Lighting on Subject
      ctx.shadowBlur = 0;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(heroCenterX - 10, heroCenterY - 200);
      ctx.lineTo(heroCenterX + 195, heroCenterY - 60);
      ctx.lineTo(heroCenterX + 160, heroCenterY + 175);
      ctx.stroke();

      // Subject Core Highlight Icon / Energy Mark
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 64px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", heroCenterX, heroCenterY);

      // Subject Descriptor Badge (Clean, Pro)
      const subjectName = (analysisResult?.mainSubject || "HERO SUBJECT").toUpperCase();
      ctx.font = "bold 22px sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "#000000";
      ctx.shadowBlur = 10;
      ctx.fillText(subjectName.length > 28 ? subjectName.slice(0, 28) + "..." : subjectName, heroCenterX, heroCenterY + 140);

      ctx.restore();

      drawPostProcessingAndText();
    };

    const drawPostProcessingAndText = () => {
      // 5. High-Impact YouTube Vignette & Contrast Pass
      const vignette = ctx.createRadialGradient(640, 360, 350, 640, 360, 800);
      vignette.addColorStop(0, "rgba(0,0,0,0.0)");
      vignette.addColorStop(0.7, "rgba(0,0,0,0.35)");
      vignette.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, 1280, 720);

      // 6. Optional High-CTR Text Overlay (Left / Center Third)
      if (includeTextOverlay) {
        const textToRender = (customThumbText || analysisResult?.thumbnail?.text || "UNBELIEVABLE!").trim();
        if (textToRender) {
          ctx.save();
          const fontSizePx = Math.round(thumbFontSize * 1.8);
          ctx.font = `900 ${fontSizePx}px Impact, "Arial Black", sans-serif`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";

          const textX = 70;
          const textY = 360;

          // Measure text for backdrop box
          const metrics = ctx.measureText(textToRender.toUpperCase());
          const boxWidth = metrics.width + 50;
          const boxHeight = fontSizePx + 36;

          // Shadow / Backdrop Pill
          ctx.fillStyle = "rgba(0, 0, 0, 0.88)";
          ctx.beginPath();
          ctx.roundRect(textX - 20, textY - boxHeight / 2, boxWidth, boxHeight, 14);
          ctx.fill();

          // Border for Badge
          ctx.lineWidth = 4;
          ctx.strokeStyle = thumbTextColor;
          ctx.stroke();

          // Heavy Black Text Stroke
          ctx.lineWidth = 14;
          ctx.strokeStyle = "#000000";
          ctx.strokeText(textToRender.toUpperCase(), textX, textY);

          // Vibrant Text Fill
          ctx.fillStyle = thumbTextColor;
          ctx.fillText(textToRender.toUpperCase(), textX, textY);

          ctx.restore();
        }
      }
    };

    renderCompleteThumbnail();
  }, [
    analysisResult,
    customGeneratedImage,
    selectedStyle,
    customThumbText,
    includeTextOverlay,
    thumbTextColor,
    thumbFontSize,
  ]);

  // Download rendered 16:9 Thumbnail (1280x720 PNG)
  const handleDownloadThumbnail = () => {
    if (!thumbnailCanvasRef.current) return;
    const link = document.createElement("a");
    link.download = `YouTube_Thumbnail_1280x720_${(analysisResult?.titles?.bestTitle || "New").replace(/[^a-z0-9]/gi, "_")}.png`;
    link.href = thumbnailCanvasRef.current.toDataURL("image/png");
    link.click();
  };

  // Jump Video to Timestamp
  const jumpToTimestamp = (tsStr: string) => {
    if (!videoRef.current) return;
    const match = tsStr.match(/(\d+):(\d+)/);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      videoRef.current.currentTime = mins * 60 + secs;
      videoRef.current.play();
    }
  };

  // Copy helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleTransferToEditor = () => {
    if (videoUrl && metadata && onSendToEditor) {
      onSendToEditor(videoUrl, metadata);
    } else {
      setActiveTab("editor");
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* Header Banner */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <h2 className="text-base font-bold text-white tracking-tight">
              YouTube AI Video & Miniatyura Studiyasi (Noldan Yaratish)
            </h2>
            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
              100% NEW THUMBNAIL FROM SCRATCH
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Videodan kadr qirqib olinmaydi: AI video mazmunini tushunib, asosiy obyektni noldan 16:9 formatdagi yuqori darajali kinematik miniatyurada qayta yaratadi.
          </p>
        </div>

        <button
          id="analyzer-load-demo-btn"
          onClick={handleLoadDemoVideo}
          className="px-3.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Film className="w-3.5 h-3.5 text-red-400" />
          <span>Namuna Videoni Yuklash</span>
        </button>
      </div>

      {/* Upload & Setup Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Video Player / Dropzone (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 overflow-hidden shadow-xl">
            {videoUrl ? (
              <div className="relative bg-black aspect-video flex items-center justify-center">
                <video
                  id="analyzer-video-preview"
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  onLoadedMetadata={handleLoadedMetadata}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div
                id="analyzer-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) {
                    handleFileChange(e.dataTransfer.files[0]);
                  }
                }}
                className="p-8 sm:p-12 border-2 border-dashed border-zinc-800 hover:border-red-500/80 rounded-lg flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-zinc-950/40 hover:bg-zinc-900/40"
              >
                <div className="w-14 h-14 rounded-lg bg-red-600/10 text-red-500 flex items-center justify-center mb-3">
                  <Upload className="w-7 h-7" />
                </div>
                <h3 className="font-bold text-sm text-white">Video Faylni Yuklang (Content Reference)</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                  MP4, WebM yoki MOV faylni tanlang. AI videoni ko‘rib, mazmunini tushunadi va yangi miniatyura yaratadi.
                </p>
                <span className="mt-3 px-3 py-1 rounded bg-zinc-900 text-[10px] font-mono text-zinc-400 border border-zinc-800">
                  Video faqat mazmun uchun ishlatiladi • Kadr qirqib olinmaydi
                </span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFileChange(e.target.files[0]);
              }}
            />

            {/* Video File Specs */}
            {metadata && (
              <div className="p-3 bg-[#0A0A0B] border-t border-zinc-800 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded bg-zinc-900/80 border border-zinc-800">
                  <span className="text-zinc-500 block text-[10px] uppercase font-mono">Davomiyligi</span>
                  <span className="font-mono font-bold text-white">{formatDuration(metadata.duration)}</span>
                </div>
                <div className="p-2 rounded bg-zinc-900/80 border border-zinc-800">
                  <span className="text-zinc-500 block text-[10px] uppercase font-mono">Ruxsat</span>
                  <span className="font-mono font-bold text-white">{metadata.resolution}</span>
                </div>
                <div className="p-2 rounded bg-zinc-900/80 border border-zinc-800">
                  <span className="text-zinc-500 block text-[10px] uppercase font-mono">Fayl Hajmi</span>
                  <span className="font-mono font-bold text-white">{metadata.size}</span>
                </div>
              </div>
            )}
          </div>

          {/* Transfer to Editor */}
          {videoUrl && (
            <div className="p-4 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white">Videoni montaj qilish va subtitr qo‘shish kerakmi?</p>
                <p className="text-[11px] text-zinc-400">Videoni to‘g‘ridan-to‘g‘ri AI Montaj studiyasiga o‘tkazing.</p>
              </div>
              <button
                id="analyzer-send-to-editor-btn"
                onClick={handleTransferToEditor}
                className="px-3.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-900/20 cursor-pointer transition-colors"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>MONTAJGA O‘TKAZISH</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Analysis Trigger & Info (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-500" />
              <span>Noldan Yaratish Parametrlari</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Video Mavzusi / Qo‘shimcha Izoh (Ixtiyoriy)
              </label>
              <input
                type="text"
                value={videoTopic}
                onChange={(e) => setVideoTopic(e.target.value)}
                placeholder="Masalan: Yangi BMW M5 tezlik sinovi"
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                AI videoni o‘zi ko‘rib tushunadi. Qo‘lda kiritish majburiy emas.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Maqsadli Auditoriya</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-white outline-none focus:border-red-500"
              >
                <option value="Umumiy YouTube Tomoshabinlari">Umumiy ko‘ngilochar / Mainstream</option>
                <option value="Geymerlar va Strimerlar">Geymerlar va Strim tomoshabinlari</option>
                <option value="Texnologiya va Gadjet Ishqibozlari">Texnologiya va IT qiziquvchilari</option>
                <option value="Avto va Tezlik Ishqibozlari">Avtomobil va Tezlik</option>
                <option value="Tadbirkorlar va Biznes">Biznes, Moliya va Marketing</option>
                <option value="Talabalar va Ta’lim">Ta’lim va Darslar</option>
              </select>
            </div>

            {/* Launch Button */}
            <button
              id="run-video-analysis-btn"
              onClick={handleAnalyze}
              disabled={analyzing || !videoUrl}
              className="w-full py-3 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 transition-all cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>{analysisProgress || "Tahlil qilinmoqda..."}</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>VIDEONI O‘RGANISH & NOLDAN YANGI MUQOVA YARATISH</span>
                </>
              )}
            </button>

            <div className="p-3 rounded bg-zinc-900/80 border border-zinc-800/80 text-[11px] text-zinc-400 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-zinc-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Noldan Yaratish Standarti:</span>
              </div>
              <ul className="text-[10px] text-zinc-400 list-disc list-inside space-y-0.5">
                <li>Video kadrlaridan skrinshot qilinmaydi</li>
                <li>Asosiy obyekt katta va dominant kompozitsiyada qayta yaratiladi</li>
                <li>Ortiqcha xalaqit beruvchi detallar olib tashlanadi</li>
                <li>16:9 YouTube 1280x720 HD format</li>
              </ul>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-lg bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-300">{errorMessage}</p>
                </div>
              </div>
              <button
                onClick={handleAnalyze}
                className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Qayta urinish</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Comprehensive Analysis Results Screen */}
      {analysisResult && (
        <div id="video-analysis-results" className="space-y-6 pt-2">
          {/* Sub-navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-3 overflow-x-auto">
            <button
              onClick={() => setActiveResultSection("thumbnail")}
              className={`px-4 py-2 rounded text-xs font-bold font-mono uppercase transition-colors cursor-pointer flex items-center gap-2 ${
                activeResultSection === "thumbnail"
                  ? "bg-red-600 text-white shadow"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>1. Noldan Yaratilgan Miniatyura (16:9)</span>
            </button>

            <button
              onClick={() => setActiveResultSection("overview")}
              className={`px-4 py-2 rounded text-xs font-bold font-mono uppercase transition-colors cursor-pointer flex items-center gap-2 ${
                activeResultSection === "overview"
                  ? "bg-red-600 text-white shadow"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>2. Video Mazmuni & Qahramon Tahlili</span>
            </button>

            <button
              onClick={() => setActiveResultSection("titles")}
              className={`px-4 py-2 rounded text-xs font-bold font-mono uppercase transition-colors cursor-pointer flex items-center gap-2 ${
                activeResultSection === "titles"
                  ? "bg-red-600 text-white shadow"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>3. YouTube Sarlavhalar (English)</span>
            </button>

            <button
              onClick={() => setActiveResultSection("seo")}
              className={`px-4 py-2 rounded text-xs font-bold font-mono uppercase transition-colors cursor-pointer flex items-center gap-2 ${
                activeResultSection === "seo"
                  ? "bg-red-600 text-white shadow"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>4. Tavsif & SEO (English)</span>
            </button>

            <button
              onClick={() => setActiveResultSection("retention")}
              className={`px-4 py-2 rounded text-xs font-bold font-mono uppercase transition-colors cursor-pointer flex items-center gap-2 ${
                activeResultSection === "retention"
                  ? "bg-red-600 text-white shadow"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>5. Retention & Montaj Auditi</span>
            </button>
          </div>

          {/* TAB 1: 100% NEW THUMBNAIL CREATED FROM SCRATCH */}
          {activeResultSection === "thumbnail" && (
            <div className="space-y-6">
              {/* Highlight Callout */}
              <div className="p-4 rounded-lg bg-gradient-to-r from-red-950/40 via-[#0E0E10] to-[#0E0E10] border border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-red-600/20 text-red-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {analysisResult.thumbnail?.title || "Kinematik 16:9 Miniatyura (Noldan Yaratilgan)"}
                    </h4>
                    <p className="text-xs text-zinc-300">
                      Asosiy qahramon ({analysisResult.mainSubject}) katta, ravshan va kinematik yoritilgan holda yangi kompozitsiyada yaratildi.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRegenerateThumbnail()}
                    disabled={generatingNewThumbnail}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${generatingNewThumbnail ? "animate-spin" : ""}`} />
                    <span>Yangi Variant Yaratish</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* 16:9 Canvas Preview (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-red-500" />
                        <span>16:9 Professional Miniatyura (1280 x 720 HD)</span>
                      </h4>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold">
                        ZERO WATERMARK • 100% NEW
                      </span>
                    </div>

                    <div className="relative aspect-video rounded overflow-hidden border border-zinc-800 shadow-2xl bg-black">
                      <canvas
                        ref={thumbnailCanvasRef}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                      <div className="text-[11px] text-zinc-400">
                        <span>Uslub: </span>
                        <strong className="text-white">{selectedStyle}</strong>
                      </div>

                      <button
                        id="download-thumbnail-png-btn"
                        onClick={handleDownloadThumbnail}
                        className="w-full sm:w-auto px-4 py-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>1280×720 PNG YUKLAB OLISH</span>
                      </button>
                    </div>
                  </div>

                  {/* Subject Recreation Blueprint */}
                  <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-2.5">
                    <h5 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-400" />
                      <span>Kompozitsiya & Kinematik Yoritish Rejasi</span>
                    </h5>
                    <div className="space-y-1.5 text-xs text-zinc-300">
                      <p>
                        <strong className="text-zinc-100">Dominant Qahramon: </strong>
                        {analysisResult.thumbnail?.subjectRecreation || "Ortiqcha detallardan tozalangan yirik obyekt."}
                      </p>
                      <p>
                        <strong className="text-zinc-100">Kompozitsiya: </strong>
                        {analysisResult.thumbnail?.composition || "Uchlik qoidasi, 3D chuqurlik va toza fon."}
                      </p>
                      <p>
                        <strong className="text-zinc-100">Yoritish: </strong>
                        {analysisResult.thumbnail?.lightingStyle || "Volumetrik yorug‘lik nurlari va qirrali rim lighting."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Thumbnail Controls & Styles (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Style Presets */}
                  <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-amber-400" />
                      <span>Kinematik Uslubni Tanlash</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        "Cinematic Blockbuster 4K",
                        "Vibrant Hyper-Pop (MrBeast Vibe)",
                        "Dark Mystery & Suspense",
                        "Studio Pro 3D Minimalist",
                      ].map((style) => (
                        <button
                          key={style}
                          onClick={() => {
                            setSelectedStyle(style);
                            handleRegenerateThumbnail(style);
                          }}
                          className={`p-2.5 rounded text-left text-xs font-semibold transition-all border cursor-pointer ${
                            selectedStyle === style
                              ? "bg-red-600/20 border-red-500 text-white font-bold"
                              : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Overlay Controls */}
                  <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                        Matn Qo‘shish (Ixtiyoriy)
                      </h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeTextOverlay}
                          onChange={(e) => setIncludeTextOverlay(e.target.checked)}
                          className="accent-red-500 cursor-pointer"
                        />
                        <span className="text-xs text-zinc-300">Matnni ko‘rsatish</span>
                      </label>
                    </div>

                    {includeTextOverlay && (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                            Qisqa Inglizcha Matn (2-4 so‘z)
                          </label>
                          <input
                            type="text"
                            value={customThumbText}
                            onChange={(e) => setCustomThumbText(e.target.value)}
                            placeholder="UNBELIEVABLE!"
                            className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs font-bold text-yellow-400 uppercase outline-none focus:border-red-500 font-mono"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                              Matn Rangi
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={thumbTextColor}
                                onChange={(e) => setThumbTextColor(e.target.value)}
                                className="w-8 h-8 rounded border border-zinc-700 bg-zinc-900 cursor-pointer"
                              />
                              <span className="text-xs font-mono text-zinc-300">{thumbTextColor}</span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                              O‘lcham ({thumbFontSize}px)
                            </label>
                            <input
                              type="range"
                              min="28"
                              max="68"
                              value={thumbFontSize}
                              onChange={(e) => setThumbFontSize(parseInt(e.target.value, 10))}
                              className="w-full accent-red-500 mt-2"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* AI Image Generation Prompt Box */}
                  <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono font-bold text-zinc-400">
                        AI Rasm Prompti (Midjourney / Imagen / DALL-E)
                      </span>
                      <button
                        onClick={() =>
                          handleCopy(
                            analysisResult.thumbnail?.prompt || "",
                            "thumbPrompt"
                          )
                        }
                        className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1 font-mono cursor-pointer"
                      >
                        {copiedKey === "thumbPrompt" ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>Nusxa olish</span>
                      </button>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed font-mono bg-zinc-950 p-3 rounded border border-zinc-900 select-all">
                      {analysisResult.thumbnail?.prompt}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      Ushbu prompt video kadrlaridan emas, balki videoning mazmuni asosida noldan yangi 16:9 kompozitsiya yaratish uchun tuzilgan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Real Video Content Overview */}
          {activeResultSection === "overview" && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800">
                <h3 className="text-sm font-bold text-white">
                  Videoning Haqiqiy Mazmuni (Content Understanding)
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  AI videoni ko‘rib, quyidagi asosiy qahramon va voqealarni aniqladi.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Asosiy Qahramon / Mavzu (Main Subject)
                    </span>
                    <p className="text-sm font-bold text-white mt-1">
                      {analysisResult.mainSubject || "Videoda aniqlangan mavzu"}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Asosiy Harakat (Main Action)
                    </span>
                    <p className="text-xs text-zinc-300 mt-1">
                      {analysisResult.mainAction || "Videoda sodir bo‘layotgan jarayon"}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Muhim Obyektlar / Vositalar / Personajlar
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {analysisResult.importantObjects?.map((obj, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-200"
                        >
                          📦 {obj}
                        </span>
                      )) || <span className="text-xs text-zinc-500">Obyektlar aniqlandi</span>}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Joylashuv / Muhit (Location)
                    </span>
                    <p className="text-xs text-zinc-300 mt-1">
                      {analysisResult.location || "Bu ma’lumotni videodan aniq aniqlab bo‘lmadi."}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Eng Qiziqarli Moment / Vizual Burilish
                    </span>
                    <p className="text-xs text-amber-300 font-semibold mt-1">
                      ⚡ {analysisResult.unexpectedMoments || "Eng dinamik jarayon"}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-mono font-bold text-zinc-500 block">
                      Ketma-ket Asosiy Voqealar (Major Events)
                    </span>
                    <div className="space-y-1.5 mt-1.5">
                      {analysisResult.majorEvents?.map((evt, i) => (
                        <div key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                          <span className="text-red-400 font-mono font-bold">0{i + 1}.</span>
                          <span>{evt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Automatic English Titles */}
          {activeResultSection === "titles" && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Haqiqiy Video Mazmuniga Asoslangan YouTube Sarlavhalari (English)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Hech qanday yolg‘on clickbait yo‘q. Faqat videoda chindan mavjud voqealar aks etgan.
                  </p>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono font-bold">
                  HIGH CTR FORMULAS
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {/* 1. Best Title */}
                <div className="p-4 rounded-lg bg-gradient-to-r from-red-950/30 to-[#0E0E10] border border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-mono font-bold">
                        1. BEST TITLE
                      </span>
                      <span className="text-[11px] text-emerald-400 font-mono font-bold">Yuqori Tavsiya</span>
                    </div>
                    <h4 className="text-base font-bold text-white mt-1.5 font-sans">
                      {analysisResult.titles?.bestTitle}
                    </h4>
                  </div>
                  <button
                    onClick={() => handleCopy(analysisResult.titles?.bestTitle || "", "bestTitle")}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedKey === "bestTitle" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "bestTitle" ? "Nusxalandi!" : "Nusxa Olish"}</span>
                  </button>
                </div>

                {/* 2. Alternative Title */}
                <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono font-bold">
                      2. ALTERNATIVE TITLE
                    </span>
                    <h4 className="text-sm font-bold text-zinc-200 mt-1.5 font-sans">
                      {analysisResult.titles?.alternativeTitle}
                    </h4>
                  </div>
                  <button
                    onClick={() => handleCopy(analysisResult.titles?.alternativeTitle || "", "altTitle")}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedKey === "altTitle" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "altTitle" ? "Nusxalandi!" : "Nusxa Olish"}</span>
                  </button>
                </div>

                {/* 3. Curiosity Title */}
                <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold">
                      3. CURIOSITY TITLE
                    </span>
                    <h4 className="text-sm font-bold text-zinc-200 mt-1.5 font-sans">
                      {analysisResult.titles?.curiosityTitle}
                    </h4>
                  </div>
                  <button
                    onClick={() => handleCopy(analysisResult.titles?.curiosityTitle || "", "curiosityTitle")}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedKey === "curiosityTitle" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "curiosityTitle" ? "Nusxalandi!" : "Nusxa Olish"}</span>
                  </button>
                </div>

                {/* 4. Shorts Title */}
                <div className="p-4 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-bold">
                      4. SHORTS TITLE
                    </span>
                    <h4 className="text-sm font-bold text-zinc-200 mt-1.5 font-sans">
                      {analysisResult.titles?.shortsTitle}
                    </h4>
                  </div>
                  <button
                    onClick={() => handleCopy(analysisResult.titles?.shortsTitle || "", "shortsTitle")}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedKey === "shortsTitle" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "shortsTitle" ? "Nusxalandi!" : "Nusxa Olish"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Shared English Description & SEO */}
          {activeResultSection === "seo" && (
            <div className="space-y-5">
              {/* Description */}
              <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span>YouTube Video Tavsifi (English Description & Chapters)</span>
                  </h4>
                  <button
                    onClick={() => handleCopy(analysisResult.seo?.description || "", "seoDesc")}
                    className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === "seoDesc" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "seoDesc" ? "Nusxalandi!" : "Tavsifdan Nusxa Olish"}</span>
                  </button>
                </div>

                <textarea
                  readOnly
                  rows={8}
                  value={analysisResult.seo?.description}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded p-3 text-xs text-zinc-200 font-mono leading-relaxed outline-none resize-none"
                />
              </div>

              {/* Tags & Keywords */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Tags */}
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-400" />
                      <span>YouTube Teglari (Tags)</span>
                    </h4>
                    <button
                      onClick={() => handleCopy(analysisResult.seo?.tags || "", "seoTags")}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === "seoTags" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Nusxa olish</span>
                    </button>
                  </div>
                  <p className="text-xs font-mono text-zinc-300 bg-zinc-950 p-3 rounded border border-zinc-900 leading-relaxed">
                    {analysisResult.seo?.tags}
                  </p>
                </div>

                {/* Hashtags & Keywords */}
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-2">
                    <Hash className="w-4 h-4 text-purple-400" />
                    <span>Heshteglar & Qidiruv Kalit So‘zlari</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {analysisResult.seo?.hashtags?.map((tag, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded bg-purple-950/40 border border-purple-800/40 text-purple-300 text-xs font-mono font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-zinc-800">
                    <span className="text-[10px] text-zinc-500 font-mono uppercase block mb-1.5">
                      Kalit So‘zlar:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysisResult.seo?.keywords?.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Retention & Montaj Auditi */}
          {activeResultSection === "retention" && (
            <div className="space-y-5">
              {/* Hook Score & Verdict Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-zinc-400">
                      Dastlabki 5 Soniya Ilgak Bali (Hook Score)
                    </span>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span
                        className={`text-4xl font-black font-mono ${
                          analysisResult.hookScore >= 85
                            ? "text-emerald-400"
                            : analysisResult.hookScore >= 70
                            ? "text-amber-400"
                            : "text-red-400"
                        }`}
                      >
                        {analysisResult.hookScore}
                      </span>
                      <span className="text-zinc-500 font-bold text-lg">/100</span>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-300 mt-3">{analysisResult.hookAnalysis}</p>
                </div>

                <div className="md:col-span-2 p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">
                        Tomoshabinni Ushlab Qolish Xulosasi
                      </span>
                      <span className="text-[11px] text-emerald-400 font-medium font-mono">
                        Browse & Suggested
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white mt-1.5">{analysisResult.verdict}</h4>
                    <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
                      {analysisResult.retentionEstimate}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap gap-2">
                    {analysisResult.engagementTips?.map((tip, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-300"
                      >
                        💡 {tip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Strong vs Weak Moments */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider">
                      Kuchli Tomonlar (Tomoshabin Qiziqishi Yuqori)
                    </h4>
                  </div>
                  <div className="space-y-2.5">
                    {analysisResult.strongMoments?.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded bg-emerald-950/20 border border-emerald-500/20 flex items-start gap-2.5 text-xs text-zinc-200"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider">
                      Xavfli Joylar (Chiqib Ketish Ehtimoli Yuqori)
                    </h4>
                  </div>
                  <div className="space-y-2.5">
                    {analysisResult.weakMoments?.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded bg-red-950/20 border border-red-500/20 flex items-start gap-2.5 text-xs text-zinc-200"
                      >
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Suggested Cuts */}
              {analysisResult.suggestedCuts && analysisResult.suggestedCuts.length > 0 && (
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-amber-400" />
                      <span>Tavsiya Etilgan Montaj Qirqishlari (Pacing Fixes)</span>
                    </h4>
                    <span className="text-[11px] text-zinc-500">Vaqt belgisini bosing</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {analysisResult.suggestedCuts.map((cut, idx) => (
                      <div key={idx} className="p-3 rounded bg-zinc-900 border border-zinc-800 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => jumpToTimestamp(cut.timestamp)}
                            className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[11px] font-mono font-bold hover:bg-amber-500 hover:text-black transition-colors cursor-pointer"
                          >
                            ⏱️ {cut.timestamp}
                          </button>
                          <span className="text-[10px] text-red-400 font-semibold">{cut.issue}</span>
                        </div>
                        <p className="text-xs text-zinc-300 pt-1">
                          <strong className="text-white">Yechim: </strong>
                          {cut.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Shorts Opportunities */}
              {analysisResult.shortsOpportunities && analysisResult.shortsOpportunities.length > 0 && (
                <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
                  <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-2">
                    <Flame className="w-4 h-4 text-red-500" />
                    <span>Viral Shorts Ajratib Olish Imkoniyatlari (9:16)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {analysisResult.shortsOpportunities.map((short, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded bg-zinc-900 border border-zinc-800 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-bold font-mono">
                              {short.format || "9:16 SHORTS"}
                            </span>
                            <span className="text-xs font-mono text-zinc-400">{short.timestamp}</span>
                          </div>
                          <h5 className="font-bold text-xs sm:text-sm text-white mt-1">{short.title}</h5>
                          <p className="text-xs text-zinc-400 mt-1">{short.hook}</p>
                        </div>
                      </div>
                    ))}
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
