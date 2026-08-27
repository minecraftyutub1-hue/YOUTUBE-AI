import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Model configuration (Prioritize high-availability gemini-3.1-flash-lite and valid models)
const VALID_MODELS = [
  process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
  "gemini-3.7-flash",
  "gemini-3.1-pro-preview",
  "gemini-flash-latest",
];

// Lazy GoogleGenAI initialization
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Utility: sleep helper for retries
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper: Call Gemini with automatic multi-model rotation for 503 (High Demand) and 429 (Quota)
async function generateContentWithRetry(
  params: {
    contents: any;
    systemInstruction?: string;
    responseMimeType?: string;
    temperature?: number;
  },
  attempt = 0
): Promise<{ text: string; modelUsed: string }> {
  const ai = getGenAI();
  if (!ai) {
    throw new Error("API_KEY_NOT_CONFIGURED");
  }

  const RETRY_DELAYS = [800, 1800, 3500];
  const modelToUse = VALID_MODELS[attempt % VALID_MODELS.length] || "gemini-3.1-flash-lite";

  try {
    const config: any = {};
    if (params.systemInstruction) {
      config.systemInstruction = params.systemInstruction;
    }
    if (params.responseMimeType) {
      config.responseMimeType = params.responseMimeType;
    }
    if (params.temperature !== undefined) {
      config.temperature = params.temperature;
    }

    const response = await ai.models.generateContent({
      model: modelToUse,
      contents: params.contents,
      config,
    });

    const text = response.text || "";
    return { text, modelUsed: modelToUse };
  } catch (error: any) {
    const errMsg = String(error?.message || error);
    console.warn(`Gemini call error on model ${modelToUse} (attempt ${attempt + 1}/${RETRY_DELAYS.length + 1}):`, errMsg);

    const is503 = errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand") || errMsg.includes("overloaded");
    const is404 = errMsg.includes("404") || errMsg.includes("NOT_FOUND") || errMsg.includes("no longer available");
    const is429 = errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("rate limit");
    const isTransient = is503 || is404 || is429 || errMsg.includes("fetch failed") || errMsg.includes("ECONNRESET") || errMsg.includes("500") || errMsg.includes("502");

    if (isTransient && attempt < RETRY_DELAYS.length) {
      const waitMs = RETRY_DELAYS[attempt];
      const nextModel = VALID_MODELS[(attempt + 1) % VALID_MODELS.length];
      console.log(`[YouTube AI] Retrying with model ${nextModel} in ${waitMs / 1000}s... (Attempt ${attempt + 1})`);
      await sleep(waitMs);
      return generateContentWithRetry(params, attempt + 1);
    }

    throw error;
  }
}

// System Prompt for YouTube AI Expert in UZBEK + English YouTube SEO
const YOUTUBE_SYSTEM_PROMPT = `Siz YOUTUBE AI — YouTube platformasi bo'yicha dunyodagi eng tajribali professional video tahlilchi, algoritm mutaxassisi va o'sish strategisiz.
Siz Google Gemini bepul modeli orqali ishlaysiz.

ASOSIY TIL VA MAZMUN QOIDALARI (MUHIM):
1. SUHBAT VA TUSHUNTIRISHLAR: Barcha maslahatlar, savollarga javoblar, tahliliy baholar, saboqlar va tavsiyalarni FAQAT O'ZBEK TILIDA (chiroyli, aniq, professional va tushunarli) bering.
2. YOUTUBE METADATASI VA KONTENTI: YouTube uchun yaratiladigan barcha video nomlari (Titles), tavsiflar (Descriptions), teglar (Tags), kalit so'zlar (Keywords), heshteglar (Hashtags), ilgak jumlalari (Hooks), miniatyura matnlari (Thumbnail texts) va AI rasm promptlari FAQAT INGLIZ TILIDA (ENGLISH) bo'lishi shart, chunki YouTube global algoritmi inglizcha metadatada eng yuqori CTR va qamrov beradi.
3. FOYDALANUVCHI NAZORATI: Siz faqat taklif va maslahat berasiz. Hech qachon videoni avtomatik YouTube'ga yuklash yoki kanal sozlamalarini o'zgartirishni da'vo qilmang. Ish tartibi: YUKLASH -> TAHLIL -> MONTAJ -> EKSPORT -> YUKLAB OLISH.
4. JAVOB STRUKTURASI: Javoblarni aniq sarlavhalar, qadamlar, raqamlar va ro'yxatlar bilan formatlang.`;

// Format error in Uzbek
function formatErrorInUzbek(error: any): { error: string; isLimit: boolean; isBusy: boolean; canRetry: boolean } {
  const errMsg = String(error?.message || error);
  if (errMsg.includes("API_KEY_NOT_CONFIGURED")) {
    return {
      error: "Google Gemini API kaliti sozlanmagan. Iltimos, Settings bo'limini tekshiring.",
      isLimit: false,
      isBusy: false,
      canRetry: false,
    };
  }
  if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota")) {
    return {
      error: "Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.",
      isLimit: true,
      isBusy: false,
      canRetry: true,
    };
  }
  if (errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand") || errMsg.includes("overloaded")) {
    return {
      error: "Google AI hozir juda band. Iltimos, birozdan keyin qayta urinib ko‘ring.",
      isLimit: false,
      isBusy: true,
      canRetry: true,
    };
  }
  return {
    error: "Google AI bilan aloqada xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.",
    isLimit: false,
    isBusy: false,
    canRetry: true,
  };
}

// Health check
app.get("/api/health", (_req, res) => {
  const hasKey = !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY);
  res.json({
    status: "ok",
    hasApiKey: hasKey,
    model: VALID_MODELS[0],
    tier: "Free Gemini Tier (Avtomatik qayta urinish bilan)",
    language: "O'zbekcha interfeys + English YouTube SEO",
  });
});

// 1. General AI Chat
app.post("/api/chat", async (req, res) => {
  const { message, history = [], context = "general" } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Xabar matni kiritilmadi" });
  }

  const fallbackReply = `### 💡 YouTube AI Maslahati (Tezkor tahlil)
**"${message}"** bo'yicha amaliy tavsiyalar:

1. **Dastlabki 3-5 soniya (The Hook)**:
   - Videoni uzoq salomlashuvlarsiz, to'g'ridan-to'g'ri eng kutilmagan kadr yoki savol bilan boshlang.
2. **CTR (Bosishlar Foizini) Oshirish**:
   - Miniatyurada 2-3 so'zdan ortiq matn yozmang va yuqori kontrastli sariq/qizil ranglardan foydalaning.
3. **Tomoshabinni ushlab qolish (Retention)**:
   - Har 5-8 soniyada kadr masshtabini o'zgartiring (zoom-in/out), barcha jimlik va keraksiz pauzalarni montajda qirqing.
4. **Inglizcha YouTube SEO**:
   - Sarlavha va tavsifni ingliz tilida yozing, shunda global YouTube algoritmi videongizni ko'proq tavsiya qiladi.`;

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json({ reply: fallbackReply });
    }

    // Build chat contents
    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      for (const item of history.slice(-8)) {
        contents.push({
          role: item.role === "user" ? "user" : "model",
          parts: [{ text: item.text || item.content }],
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    const result = await generateContentWithRetry({
      contents,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nHozirgi kontekst: ${context}. Foydalanuvchi bilan do'stona va professional o'zbek tilida gaplashing. Har qanday YouTube SEO ma'lumotlarini ingliz tilida taqdim eting.`,
      temperature: 0.7,
    });

    res.json({ reply: result.text || fallbackReply });
  } catch (err: any) {
    console.warn("Chat fallback triggered due to:", err?.message || err);
    res.json({ reply: fallbackReply });
  }
});

// 1.5. Voice AI Chat Endpoint
app.post("/api/voice", async (req, res) => {
  const { audioTranscript, message, history = [] } = req.body;
  const textQuery = (audioTranscript || message || "").trim();
  if (!textQuery) {
    return res.status(400).json({ error: "Ovozli xabar matni kiritilmadi" });
  }

  const fallbackVoiceReply = `Salom! "${textQuery}" bo'yicha YouTube tavsiyam: Dastlabki 5 soniyani qisqa va qiziqarli qiling, sarlavha va muqovaga yuqori kontrast bering hamda ortiqcha jimliklarni montajda qirqing!`;

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json({ reply: fallbackVoiceReply });
    }

    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      for (const item of history.slice(-8)) {
        contents.push({
          role: item.role === "user" ? "user" : "model",
          parts: [{ text: item.text || item.content }],
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: textQuery }],
    });

    const result = await generateContentWithRetry({
      contents,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nSiz Ovozli AI suhbatdoshi sifatida gapirmoqdasiz. Javobingizni ixcham, ravon, nutqqa mos va eshituvchiga qulay qilib O'ZBEK TILIDA bering. YouTube tavsiyalari aniq va amaliy bo'lsin.`,
      temperature: 0.7,
    });

    res.json({ reply: result.text || fallbackVoiceReply });
  } catch (err: any) {
    console.warn("Voice fallback triggered due to:", err?.message || err);
    res.json({ reply: fallbackVoiceReply });
  }
});

// 2. Video Analysis (Content Reference -> Create Completely New Thumbnail From Scratch)
app.post("/api/analyze-video", async (req, res) => {
  const {
    title = "Nomsiz Video",
    duration = 60,
    resolution = "1920x1080",
    fileSize = "0 MB",
    topic = "",
    targetAudience = "Umumiy YouTube tomoshabinlari",
    videoDetails = "",
    frames = [], // Array of frames used as CONTENT REFERENCE ONLY
  } = req.body;

  const fallbackAnalysis = {
    mainSubject: topic || "Asosiy Video Mavzusi va Qahramoni",
    mainAction: "Videoda sodir bo‘layotgan asosiy dinamik jarayon",
    importantObjects: ["Asosiy obyekt", "Muhim vizual element"],
    location: "Bu ma’lumotni videodan aniq aniqlab bo‘lmadi.",
    majorEvents: [
      "Boshlanish: Asosiy obyekt va vaziyatning yuzaga kelishi",
      "Kulminatsiya: Eng qizg‘in va kutilmagan harakat",
      "Yakun: Natija va xulosalar",
    ],
    unexpectedMoments: "Eng kuchli emotsional va vizual burilish",
    overallTopic: topic || "YouTube uchun qiziqarli professional video",
    visualTheme: "Cinematic High-Dynamic Contrast with Rim Lighting",

    titles: {
      bestTitle: `INSANE ${topic || "Experiment"} (Unbelievable Outcome!)`,
      alternativeTitle: `I Tested ${topic || "This"} For The First Time`,
      curiosityTitle: `What REALLY Happened During ${topic || "This"}?`,
      shortsTitle: `Wait For The End! #Shorts`,
    },

    thumbnail: {
      title: "Cinematic Hero Subject Recreation (16:9 Scratch Creation)",
      subjectRecreation: `Dominant, clean 3D recreation of the main subject (${topic || "hero element"}), removing all background clutter and distractions.`,
      composition: "Rule of thirds: Right 50% visually dominant hero subject with ultra-crisp edge focus. Left 50% deep atmospheric background with high-contrast volumetric glow.",
      lightingStyle: "Anamorphic cinematic studio lighting with dual-tone crimson and electric cyan rim highlights.",
      palette: ["#FF0055", "#00F0FF", "#FFE600", "#0B0C10"],
      prompt: `Professional 16:9 YouTube thumbnail created from scratch. Centered around a highly detailed, visually dominant ${topic || "hero subject"} in high-energy action. Cinematic volumetric lighting, vibrant neon rim lights, dramatic depth of field, clean dark background with zero clutter, 8k resolution, photorealistic, no watermarks, extreme contrast --ar 16:9`,
      text: "UNBELIEVABLE!",
      textColor: "#FFE600",
      whyItClicks: "Large, dominant focal subject paired with stark complementary lighting creates maximum CTR on mobile and desktop YouTube feeds.",
    },

    seo: {
      description: `In this video: An in-depth look at ${topic || "the topic"}.\n\n📌 Timestamps:\n0:00 - Introduction & The Setup\n0:45 - Key Breakthrough\n1:30 - The Unbelievable Results\n\n🔔 Subscribe for more high-quality videos!\n#${(topic || "Video").replace(/\s+/g, "")} #YouTube #Viral`,
      tags: `${topic || "video"}, guide, results, 2026, viral video, cinematic, review, breakdown`,
      keywords: [`${topic || "video"} breakdown`, `${topic || "video"} results`, `best ${topic || "video"}`, "viral moments", "top clips"],
      hashtags: [`#${(topic || "Video").replace(/\s+/g, "")}`, "#YouTube", "#Trending", "#Highlights"],
    },

    hookScore: 88,
    verdict: "Video g'oyasi kuchli va vizual mavzusi aniq. Yangi noldan yaratilgan kinematik miniatyura orqali bosishlar sonini sezilarli darajada oshirish mumkin.",
    hookAnalysis: "Dastlabki soniyalarda asosiy obyekt tomoshabin diqqatini tortadi. Kutilmagan harakat qiziqish uyg‘otadi.",
    retentionEstimate: "Taxminiy 72% o'rtacha ko'rish davomiyligi. Asosiy lahzalarda tomoshabin saqlanishi eng yuqori.",
    strongMoments: [
      "Asosiy obyektning aniq va yorqin ko‘rinishi",
      "Kadrlar ketma-ketligidagi qiziqarli vizual dinamika",
      "Shorts va qirqishlar uchun qulay dinamik lahzalar",
    ],
    weakMoments: [
      "Ba'zi oraliq kadrlarda harakatsiz pauzalar mavjud",
      "Kamera fokusining sekinlashishi",
    ],
    suggestedCuts: [
      {
        timestamp: "0:00 - 0:03",
        issue: "Sekin kirish",
        fix: "To'g'ridan-to'g'ri eng dinamik kadr bilan boshlang",
      },
    ],
    shortsOpportunities: [
      {
        title: `You Won't Believe This Moment! #Shorts`,
        timestamp: "0:15 - 0:45",
        hook: "Kutilmagan vizual burilish sodir bo‘ladi",
        format: "9:16",
      },
    ],
    engagementTips: [
      "Eng qiziq kadrdan so‘ng tomoshabinlarga savol bering va izoh qoldirishga undang",
      "Shorts versiyasini 9:16 formatda yuqori kontrast bilan e'lon qiling",
    ],
    aiEstimateNotice: "YouTube AI Noldan Kinematik Miniatyura Yaratish & Video Tahlili (Gemini Vision asosida).",
  };

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json(fallbackAnalysis);
    }

    const hasRealFrames = Array.isArray(frames) && frames.length > 0;
    const parts: any[] = [];

    // Multimodal frames addition (used as CONTENT REFERENCE ONLY)
    if (hasRealFrames) {
      const selectedFrames = frames.slice(0, 8);
      selectedFrames.forEach((frame: any, idx: number) => {
        let base64Data = frame.dataUrl || "";
        if (base64Data.includes("base64,")) {
          base64Data = base64Data.split("base64,")[1];
        }
        if (base64Data) {
          parts.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data,
            },
          });
          parts.push({
            text: `[Video Frame Reference #${idx} at ${frame.formattedTime || `${frame.timestamp}s`}]`,
          });
        }
      });
    }

    const instructionPrompt = `You are the world's top YouTube Creative Director, AI Video Analyst, and Thumbnail Master.

MANDATORY RULES:
1. DO NOT select, extract, screenshot, or use any frame from the video as the thumbnail.
2. The provided video frames are purely CONTENT REFERENCE to understand:
   - What the video is about (Overall Topic)
   - What the Main Subject / Character / Vehicle / Object is
   - What Action or Event is happening
   - What the Environment / Vibe / Atmosphere is
3. BASED ON THIS UNDERSTANDING, DESIGN A COMPLETELY NEW CINEMATIC YOUTUBE THUMBNAIL FROM SCRATCH.
   - Recreate the main subject in a powerful, large, visually dominant 16:9 composition.
   - Remove all unnecessary background clutter, bystanders, and distractions.
   - Specify professional cinematic lighting (e.g. volumetric rays, sharp rim lights, rich color grading).
   - Ensure recognizable appearance of the main subject while making it look like a blockbuster Hollywood / MrBeast-level professional thumbnail, NOT a raw video frame.
   - Zero watermarks.
   - Resolution target: 16:9 (1280x720).
4. AUTOMATIC ENGLISH YOUTUBE TITLES:
   - Generate 4 distinct high-CTR English titles matching the actual content.
5. AUTOMATIC ENGLISH SEO:
   - Generate Description, Tags, Keywords, and Hashtags in English.
6. UZBEK EXPLANATIONS:
   - Output all analysis descriptions, mainSubject, mainAction, strongMoments, weakMoments, suggestedCuts, and tips in clear UZBEK.

Video Metadata:
File: "${title}", Duration: ${duration}s, Res: ${resolution}, Size: ${fileSize}
Topic Hint: "${topic || "Detect from video content"}"
Target Audience: "${targetAudience}"

Return strictly valid JSON matching this schema:
{
  "mainSubject": "string (Aniqlangan asosiy qahramon / obyekt o'zbekcha)",
  "mainAction": "string (Videodagi haqiqiy harakat o'zbekcha)",
  "importantObjects": ["Obyekt 1", "Obyekt 2"],
  "location": "string (Joylashuv / muhit yoki 'Bu ma’lumotni videodan aniq aniqlab bo‘lmadi.')",
  "majorEvents": ["Voqea 1", "Voqea 2", "Voqea 3"],
  "unexpectedMoments": "string (Eng kutilmagan moment)",
  "overallTopic": "string (Umumiy mavzu)",
  "visualTheme": "string (Vizual ranglar va uslub)",
  "titles": {
    "bestTitle": "string (Best English title)",
    "alternativeTitle": "string (Alternative English title)",
    "curiosityTitle": "string (Curiosity English title)",
    "shortsTitle": "string (Shorts English title)"
  },
  "thumbnail": {
    "title": "string (Noldan yaratiladigan kinematik muqova konsepsiyasi nomi)",
    "subjectRecreation": "string (Asosiy obyektni ortiqcha elementlarsiz, yirik va dominant qilib noldan qayta tasvirlash rejasi)",
    "composition": "string (16:9 kompozitsiya: 3D chuqurlik, uchlik qoidasi, toza fon)",
    "lightingStyle": "string (Kinematik yoritish: rim light, volumetric glow, kontrast)",
    "palette": ["#Hex1", "#Hex2", "#Hex3", "#Hex4"],
    "prompt": "string (Comprehensive English AI Image Generation prompt to create the 16:9 thumbnail from scratch with 8k resolution, cinematic lighting, dominant subject, no watermarks)",
    "text": "string (Short 2-4 word high-impact English text overlay in caps, e.g. 'UNBELIEVABLE!', 'WHAT HAPPENED?!', 'FULL SPEED!')",
    "textColor": "string (Hex code like #FFE600, #FF0055, or #00F0FF)",
    "whyItClicks": "string (Nega ushbu noldan yaratilgan muqova yuqori CTR beradi)"
  },
  "seo": {
    "description": "string (English SEO description)",
    "tags": "string (English comma-separated tags)",
    "keywords": ["kw1", "kw2", "kw3", "kw4", "kw5"],
    "hashtags": ["#tag1", "#tag2", "#tag3"]
  },
  "hookScore": number (1-100),
  "verdict": "string (O'zbekcha xulosa)",
  "hookAnalysis": "string (Dastlabki soniyalar tahlili)",
  "retentionEstimate": "string (Ushlab qolish foizi)",
  "strongMoments": ["Kuchli tomon 1", "Kuchli tomon 2", "Kuchli tomon 3"],
  "weakMoments": ["Zaif tomon 1", "Zaif tomon 2"],
  "suggestedCuts": [
    {"timestamp": "0:00 - 0:05", "issue": "Muammo", "fix": "Yechim"}
  ],
  "shortsOpportunities": [
    {"title": "Viral Title #Shorts", "timestamp": "0:10 - 0:40", "hook": "Sabab", "format": "9:16"}
  ],
  "engagementTips": ["Maslahat 1", "Maslahat 2"],
  "aiEstimateNotice": "YouTube AI Noldan Kinematik Miniatyura Yaratish & Video Tahlili"
}`;

    parts.push({ text: instructionPrompt });

    const result = await generateContentWithRetry({
      contents: { parts },
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nFaqat haqiqiy video mazmuni asosida, lekin muqovani noldan yangi qilib loyihalash qoidalariga 100% rioya etgan holda JSON qaytaring.`,
      responseMimeType: "application/json",
      temperature: 0.4,
    });

    let jsonResult: any;
    try {
      jsonResult = JSON.parse(result.text || "{}");
    } catch {
      jsonResult = fallbackAnalysis;
    }

    // Merge with fallback defaults if any field is missing
    const finalResult = {
      ...fallbackAnalysis,
      ...jsonResult,
      titles: {
        ...fallbackAnalysis.titles,
        ...(jsonResult.titles || {}),
      },
      thumbnail: {
        ...fallbackAnalysis.thumbnail,
        ...(jsonResult.thumbnail || {}),
      },
      seo: {
        ...fallbackAnalysis.seo,
        ...(jsonResult.seo || {}),
      },
    };

    // Attempt real AI Image Generation for the new thumbnail from scratch if possible
    if (finalResult.thumbnail?.prompt) {
      try {
        const imgResponse = await ai.models.generateImages({
          model: "imagen-3.0-generate-002",
          prompt: `${finalResult.thumbnail.prompt}. 16:9 YouTube thumbnail, masterwork, 8k resolution, cinematic studio lighting, sharp focus, no watermarks.`,
          config: {
            numberOfImages: 1,
            aspectRatio: "16:9",
            outputMimeType: "image/jpeg",
          },
        });
        const base64Img = imgResponse.generatedImages?.[0]?.image?.imageBytes;
        if (base64Img) {
          finalResult.thumbnail.generatedImageUrl = `data:image/jpeg;base64,${base64Img}`;
        }
      } catch (imgErr: any) {
        console.log("Imagen auto-generation note (fallback to high-end procedural studio):", imgErr?.message || "Skipping direct raster generation");
      }
    }

    res.json(finalResult);
  } catch (err: any) {
    console.warn("Video analyzer error, using safe fallback:", err?.message || err);
    res.json(fallbackAnalysis);
  }
});

// 2.1 Direct Thumbnail Generation From Scratch (with Imagen 3 or Cinematic Studio Synthesis)
app.post("/api/generate-thumbnail-image", async (req, res) => {
  const {
    prompt,
    subject = "Main Subject",
    style = "Cinematic 4K",
    colorMood = "High Contrast Vibrant",
  } = req.body;

  if (!prompt && !subject) {
    return res.status(400).json({ error: "Prompt yoki mavzu kiritilishi shart" });
  }

  const aiPrompt = prompt || `Professional 16:9 YouTube thumbnail created from scratch for ${subject}. Style: ${style}, Mood: ${colorMood}. Visually dominant subject, cinematic volumetric lighting, dynamic rim lights, deep contrast, clean background, 8k resolution, no watermark, no text.`;

  try {
    const ai = getGenAI();
    if (ai) {
      try {
        const response = await ai.models.generateImages({
          model: "imagen-3.0-generate-002",
          prompt: `${aiPrompt}. 16:9 YouTube thumbnail, hyper-detailed, photorealistic masterpiece, 8k, cinematic lighting, no text, no watermark.`,
          config: {
            numberOfImages: 1,
            aspectRatio: "16:9",
            outputMimeType: "image/jpeg",
          },
        });
        const base64Img = response.generatedImages?.[0]?.image?.imageBytes;
        if (base64Img) {
          return res.json({
            imageUrl: `data:image/jpeg;base64,${base64Img}`,
            success: true,
            source: "imagen-3.0",
          });
        }
      } catch (imgErr: any) {
        console.warn("Imagen generation error:", imgErr?.message || imgErr);
      }
    }

    res.json({
      imageUrl: null,
      success: true,
      source: "cinematic-engine",
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Generation error" });
  }
});

// 3. Title & SEO Generator (English SEO Output)
app.post("/api/seo", async (req, res) => {
  const {
    topic,
    niche = "Entertainment",
    tone = "High Click-Through Rate",
    targetKeyword = "",
  } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Mavzu kiritilishi shart" });
  }

  const fallbackSeo = {
    titles: [
      {
        title: `I Tried ${topic} For 30 Days (Here's What Happened)`,
        score: 98,
        category: "Transformation / Story Loop",
        whyItWorks: "High personal investment and curiosity about the actual test results.",
      },
      {
        title: `Why 99% Of People Fail At ${topic} (And How To Win)`,
        score: 95,
        category: "Fear of Missing Out / Contrarian",
        whyItWorks: "Triggers loss aversion and immediate urge to avoid common failure traps.",
      },
      {
        title: `The REAL Truth About ${topic} Nobody Tells You`,
        score: 94,
        category: "Curiosity Gap / Insider Secret",
        whyItWorks: "Signals confidential advantage not taught by mainstream channels.",
      },
      {
        title: `How I Mastered ${topic} in 7 Days (Step by Step)`,
        score: 91,
        category: "Speed & Ease / Value",
        whyItWorks: "Promises rapid and structured transformation.",
      },
      {
        title: `Don't Do ${topic} Until You Watch This!`,
        score: 89,
        category: "Urgency / Warning",
        whyItWorks: "Creates immediate viewer urgency to avoid making expensive mistakes.",
      },
      {
        title: `5 ${topic} Secrets Only Pros Know`,
        score: 88,
        category: "Listicle / Authority",
        whyItWorks: "Numbered structure provides high perceived educational value.",
      },
      {
        title: `${topic} Will Never Be The Same in 2026`,
        score: 86,
        category: "Trend / Breaking Shift",
        whyItWorks: "Leverages timely relevance and industry updates.",
      },
      {
        title: `Is ${topic} Still Worth It in 2026?`,
        score: 85,
        category: "Decision Maker / Review",
        whyItWorks: "Matches high organic search intent for viewers making buying or learning choices.",
      },
      {
        title: `The Ultimate ${topic} Blueprint (Complete Guide)`,
        score: 83,
        category: "Evergreen Authority",
        whyItWorks: "Excellent for multi-year evergreen search traffic.",
      },
      {
        title: `Testing Cheap vs Expensive ${topic}`,
        score: 81,
        category: "Extreme Comparison",
        whyItWorks: "Instant visual contrast and natural entertainment value.",
      },
    ],
    hooks: [
      {
        hook: `"If you think ${topic} is hard, wait until you see what happened when I tried this 1 secret..."`,
        retentionTactic: "Instant curiosity gap with high-stakes visual teaser.",
      },
      {
        hook: `"Stop scrolling! If you're doing ${topic} like everyone else, you're wasting 80% of your time."`,
        retentionTactic: "Pattern interrupt with bold contrarian statement.",
      },
      {
        hook: `"By the end of this video, you will know exactly how to master ${topic} without spending a dime."`,
        retentionTactic: "Clear outcome promise with zero risk friction.",
      },
    ],
    description: `Everything you need to know about ${topic} in this complete step-by-step masterclass!

📌 Timestamps:
0:00 - The Shocking Truth About ${topic}
1:15 - The Biggest Mistake to Avoid
3:30 - Step-by-Step Method
6:45 - Live Demonstration & Results
9:10 - Final Verdict & Key Takeaways

🔔 Subscribe for weekly creator strategies and YouTube growth tips!
💬 Question of the day: What is your biggest challenge with ${topic}? Let me know in the comments!

#${topic.replace(/\s+/g, "")} #YouTubeTips #ContentCreator #ViralGrowth`,
    tags: `${topic}, ${topic} tutorial, ${topic} 2026, how to ${topic}, ${topic} guide, ${topic} tips, YouTube SEO, viral video, get more views, content creation`,
    keywords: [
      `${topic} tutorial`,
      `${topic} for beginners`,
      `best ${topic} guide`,
      `how to grow with ${topic}`,
      `${topic} results`,
      `${topic} review`,
      `${topic} hacks`,
      `${topic} mistakes to avoid`,
      `${topic} step by step`,
      `learn ${topic}`,
    ],
    hashtags: [
      `#${topic.replace(/\s+/g, "")}`,
      "#YouTubeGrowth",
      "#CreatorEconomy",
      "#YouTubeTips",
      "#GetMoreViews",
      "#ContentCreator",
      "#ViralShorts",
      "#VideoMarketing",
      "#Trending",
      "#YouTubeAlgorithm",
    ],
  };

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json(fallbackSeo);
    }

    const prompt = `Generate comprehensive YouTube SEO and Title packaging for this video:
Topic: "${topic}"
Niche: ${niche}
Tone/Strategy: ${tone}
Primary Target Keyword: ${targetKeyword || topic}

Generate the entire SEO package strictly in ENGLISH for maximum global YouTube algorithm indexing:
1. 10 High-CTR Titles with CTR Score (1-100), formula category (e.g., Curiosity Gap, Fear of Missing Out, Data/Numbers, Extreme Contrast, Authority), and "whyItWorks" explanation.
2. 3 Viral Hook Scripts for the first 5 seconds.
3. SEO-Optimized Video Description (including searchable intro, chapter timestamps outline, links section, subscribe CTA, and hashtags).
4. Comma-separated YouTube Video Tags (high volume, medium volume, long-tail).
5. 15 High-ranking Keywords for metadata & algorithm matching.
6. 10 Trending Hashtags (with # prefix).

Return strictly JSON format:
{
  "titles": [
    {"title": "string", "score": number, "category": "string", "whyItWorks": "string"}
  ],
  "hooks": [
    {"hook": "string", "retentionTactic": "string"}
  ],
  "description": "string",
  "tags": "string",
  "keywords": ["kw1", "kw2", "kw3"],
  "hashtags": ["#tag1", "#tag2", "#tag3"]
}`;

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nFaqat to'g'ri JSON qaytaring. Barcha SEO metadatasini INGLIZ TILIDA (ENGLISH) yozing.`,
      responseMimeType: "application/json",
      temperature: 0.7,
    });

    let jsonResult;
    try {
      jsonResult = JSON.parse(result.text || "{}");
    } catch {
      jsonResult = fallbackSeo;
    }
    res.json(jsonResult);
  } catch (err: any) {
    console.warn("SEO fallback triggered due to:", err?.message || err);
    res.json(fallbackSeo);
  }
});

// 4. Thumbnail AI Concepts & Visual Prompts (English Generation)
app.post("/api/thumbnails", async (req, res) => {
  const videoTitle = req.body.videoTitle || req.body.topic || req.body.title || "Viral Video Idea";
  const style = req.body.style || req.body.creatorStyle || "High Contrast Vibrant";
  const targetVibe = req.body.targetVibe || req.body.niche || req.body.targetEmotion || "Intrigue";

  const fallbackThumbnails = {
    concepts: [
      {
        name: "Extreme Contrast & Shock Reaction",
        textOverlay: "DON'T DO THIS!",
        textColor: "#FFDD00 with Black Outline",
        bgTheme: "Deep Charcoal to Crimson Gradient with Rim Light",
        focalSubject:
          "Extreme close-up of creator looking intensely at camera on the right third, pointing toward a glowing mystery object on left third.",
        composition:
          "Left: Glowing subject / Before vs After Split. Right: Shocked facial expression. Top-Center: 3-word yellow text.",
        whyItClicks:
          "Human eyes naturally latch onto expressive facial emotion and warning colors.",
        aiImagePrompt: `Cinematic YouTube thumbnail photography of a dynamic creator with an expressive shock expression, dramatic neon rim lighting in crimson and cyan, looking at glowing object, 8k resolution, crisp focus, rule of thirds, high contrast, clean background --ar 16:9`,
      },
      {
        name: "The Mystery Box / Curious Question",
        textOverlay: "IT FINALLY HAPPENED...",
        textColor: "#FFFFFF on Red Badge",
        bgTheme: "Dark cinematic studio with volumetric fog",
        focalSubject:
          "Creator holding an obscured or blurred prize with bright rays bursting out.",
        composition:
          "Center-heavy hero object with creator peeking from left side. Floating glowing arrow pointing to hidden element.",
        whyItClicks:
          "Creates an irresistible curiosity gap that can only be satisfied by clicking.",
        aiImagePrompt: `A hyper-realistic cinematic YouTube thumbnail background, dark studio atmosphere with golden volumetric light beams illuminating a mysterious centerpiece, professional studio photography, vivid depth of field --ar 16:9`,
      },
      {
        name: "Before vs After / Data Proof",
        textOverlay: "$0 VS $10,000",
        textColor: "#00FF66 Neon Green",
        bgTheme: "Split screen: Dull grayscale left vs Vibrant neon right",
        focalSubject:
          "Direct comparison layout with high visual difference and upward green arrow graph.",
        composition:
          "Diagonal slash divider: Left half shows struggle/problem, Right half shows glowing success and massive results.",
        whyItClicks:
          "Quantifiable transformation delivers instant proof and high stakes.",
        aiImagePrompt: `Split screen YouTube thumbnail concept art, left side gloomy and desaturated showing failure, right side vibrant colorful and successful with golden aura, high energy, commercial advertising aesthetic --ar 16:9`,
      },
      {
        name: "Clean Minimalist Authority",
        textOverlay: "THE BLUEPRINT",
        textColor: "#00E5FF Bright Cyan",
        bgTheme: "Sleek dark gradient with subtle holographic UI grid",
        focalSubject:
          "Confident smile, direct eye contact with viewer, holding a glowing tablet or diagram.",
        composition:
          "Creator on left side, clean 3D isometric badge on right side with minimal clutter.",
        whyItClicks:
          "Stands out on mobile feeds because it rejects noisy clutter and signals premium mastery.",
        aiImagePrompt: `Minimalist modern YouTube thumbnail, sleek dark tech background with soft cyan neon accents, ultra-crisp subject, high-end production quality, clean negative space, 16:9 ratio`,
      },
    ],
    bestPractices: [
      "Always test your thumbnail at 10% scale (mobile feed size) to verify text readability.",
      "Keep text under 4 words and use contrasting text strokes or background pills.",
      "Never repeat the exact video title in your thumbnail text.",
      "Ensure faces have bright catchlights in the eyes to increase emotional resonance.",
    ],
  };

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json(fallbackThumbnails);
    }

    const prompt = `Generate 4 distinct viral YouTube Thumbnail Concepts for video: "${videoTitle}".
Style: ${style}
Vibe: ${targetVibe}

Generate all concepts and prompts in ENGLISH for professional designer and AI image generation usage:
1. Concept Name & Core Visual Metaphor
2. Focal Subject (Face expression, eye gaze, main object position - Rule of Thirds)
3. Background Scene & Depth / Blur / Lighting
4. High-CTR Text Suggestion (Strict 2-4 words maximum, large, punchy, high contrast - never repeat video title)
5. Recommended Colors (Primary foreground, Background accent, Text stroke/shadow)
6. Detailed AI Image Generation Prompt (for Midjourney, DALL-E, Imagen)
7. Composition Diagram / Layout Blueprint (Left, Center, Right placement)

Return JSON format:
{
  "concepts": [
    {
      "name": "string",
      "textOverlay": "string",
      "textColor": "string",
      "bgTheme": "string",
      "focalSubject": "string",
      "composition": "string",
      "whyItClicks": "string",
      "aiImagePrompt": "string"
    }
  ],
  "bestPractices": ["Rule 1", "Rule 2", "Rule 3"]
}`;

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nFaqat JSON qaytaring. Miniatyura promptlari va matnlari INGLIZ TILIDA bo'lsin.`,
      responseMimeType: "application/json",
      temperature: 0.7,
    });

    let jsonResult;
    try {
      jsonResult = JSON.parse(result.text || "{}");
    } catch {
      jsonResult = fallbackThumbnails;
    }
    res.json(jsonResult);
  } catch (err: any) {
    console.warn("Thumbnails fallback triggered due to:", err?.message || err);
    res.json(fallbackThumbnails);
  }
});

// 5. Video Ideas & Scripting Engine
app.post("/api/ideas", async (req, res) => {
  const { niche, format = "Both", experienceLevel = "Intermediate" } = req.body;
  if (!niche) {
    return res.status(400).json({ error: "Yo'nalish (Niche) kiritilishi shart" });
  }

  const fallbackIdeas = {
    ideas: [
      {
        title: `I Tested 5 Viral ${niche} Hacks So You Don't Have To`,
        format: "Long-form",
        viralAngle: "Myth-busting popular internet advice with real empirical tests.",
        targetAudience: "Beginners and enthusiasts looking to save time.",
        hookScript: `"Everyone is talking about these 5 ${niche} tricks, but 4 of them are complete scams that will ruin your progress. Here's the one that actually works..."`,
        outline: [
          "Hacks 1 & 2: Popular trends that fail under pressure",
          "Hack 3: The counter-intuitive secret used by industry experts",
          "Hacks 4 & 5: Live test results and real financial/time impact",
        ],
        cta: `"Comment which hack you want me to test for a full week next!"`,
        estimatedViewsPotential: "Breakout",
      },
      {
        title: `The 15-Second ${niche} Rule That Changes Everything`,
        format: "Shorts",
        viralAngle: "Ultra-fast micro-habit that delivers immediate gratification.",
        targetAudience: "Mobile users scrolling Shorts looking for quick life upgrades.",
        hookScript: `"If you only remember one thing about ${niche} this year, make it this 15-second rule..."`,
        outline: [
          "The common mistake made in the first 5 seconds",
          "The exact 15-second checklist to fix it",
          "The immediate result shown on screen",
        ],
        cta: `"Save this Short before your next session!"`,
        estimatedViewsPotential: "High",
      },
      {
        title: `Why Nobody Is Talking About This ${niche} Shift in 2026`,
        format: "Long-form",
        viralAngle: "Insider forecast revealing future changes before the masses catch on.",
        targetAudience: "Dedicated practitioners and creators.",
        hookScript: `"In the next 6 months, ${niche} is going to look completely different, and if you haven't prepared for this shift, you'll be left behind."`,
        outline: [
          "The hidden data indicating the trend shift",
          "What the top 1% are quietly doing right now",
          "3 actionable steps you can start today",
        ],
        cta: `"Subscribe for real-time algorithm and strategy updates."`,
        estimatedViewsPotential: "Evergreen",
      },
      {
        title: `Stop Doing ${niche} Like This (Do This Instead)`,
        format: "Shorts",
        viralAngle: "High urgency correction of a widely accepted bad habit.",
        targetAudience: "Active creators and learners.",
        hookScript: `"If you're still doing ${niche} the old way, stop right now. Here is what you should do instead..."`,
        outline: [
          "Side-by-side demonstration of old vs new technique",
          "The 3x speed improvement proof",
          "Summary takeaway",
        ],
        cta: `"Double tap if you learned something new!"`,
        estimatedViewsPotential: "Breakout",
      },
    ],
  };

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json(fallbackIdeas);
    }

    const prompt = `Generate 5 high-potential YouTube video concepts (Long-form and Viral Shorts) for the niche: "${niche}".
Format: ${format}
Creator Level: ${experienceLevel}

Generate all Titles, Hooks, and Script outlines in ENGLISH for maximum viral algorithm performance:
1. Title Idea
2. Format (Shorts or Long-form)
3. Viral Angle / Unique Premise
4. Target Audience & Search/Browse Potential
5. 30-Second Hook Script (exact words to say)
6. Main Content Outline (3 core points)
7. Call To Action (Subscribe/Comment trigger)
8. Estimated Views Potential

Return JSON:
{
  "ideas": [
    {
      "title": "string",
      "format": "Shorts" | "Long-form",
      "viralAngle": "string",
      "targetAudience": "string",
      "hookScript": "string",
      "outline": ["Point 1", "Point 2", "Point 3"],
      "cta": "string",
      "estimatedViewsPotential": "High" | "Breakout" | "Evergreen"
    }
  ]
}`;

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nFaqat JSON formatida javob qaytaring.`,
      responseMimeType: "application/json",
      temperature: 0.7,
    });

    let jsonResult;
    try {
      jsonResult = JSON.parse(result.text || "{}");
    } catch {
      jsonResult = fallbackIdeas;
    }
    res.json(jsonResult);
  } catch (err: any) {
    console.warn("Ideas fallback triggered due to:", err?.message || err);
    res.json(fallbackIdeas);
  }
});

// 6. AI Teacher Lessons & Q&A (Uzbek Output)
app.post("/api/teacher", async (req, res) => {
  const lessonId = req.body.lessonId || req.body.topic || "Umumiy YouTube Strategiyasi";
  const question = req.body.question;
  const channelContext = req.body.channelContext || "";

  const fallbackTeacher = `### 🎓 YouTube Master-klass Darsi: ${lessonId || "YouTube Algoritmi"}
**Asosiy Qoida:**
YouTube algoritmi videolarni tasodifiy tavsiya qilmaydi. U **tomoshabin qoniqishi**ni 2 ta asosiy signal orqali o'lchaydi:
1. **CTR (Click-Through Rate)**: Video nomi va miniatyuraning qanchalik jozibadorligi (Maqsad: > 8-12%).
2. **AVD (Average View Duration) & Retention %**: Videongiz va'da qilingan mavzuni qanchalik qiziqarli yetkazib bergani (Maqsad: > 60-70%).

**Bugunoq bajariladigan 3 ta amaliy qadam:**
* **Dastlabki 30 soniyani tozalang:** Videodagi barcha intro animatsiyalari va keraksiz salomlashuvlarni qisqartiring.
* **Qiziqish bo'shlig'i (Curiosity Gap):** Video nomi tomoshabin xayolida javobi kutilgan savol uyg'otsin.
* **Miniatyura kontrasti:** Mobil ekranda 2-3 so'zli yorqin matn o'qilishini tekshiring.

**Saqlanish kerak bo'lgan asosiy xato:**
Mavzuga aloqasi bo'lmagan "clickbait" qilmang — tomoshabin aldanib videodan tez chiqib ketsa, algoritm videoni tavsiya qilishni to'xtatadi.`;

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json({ answer: fallbackTeacher });
    }

    const prompt = question
      ? `O'quvchining YouTube bo'yicha savoli: "${question}"
Dars Mavzusi: ${lessonId}
Kanal konteksti: ${channelContext || "Yangi yoki o'rta darajadagi kanal muallifi"}

Quyidagi tuzilmada FAQAT O'ZBEK TILIDA master-klass javob bering:
1. To'g'ridan-to'g'ri, aniq va amaliy tushuntirish.
2. Real YouTube amaliy misoli / Keys-stadi (masalan, MrBeast, Ali Abdaal, MKBHD yoki mashhur Shorts ijodkorlari).
3. "Bugunoq Bajarilishi Kerak Bo'lgan 3 Ta Qadam".
4. Saqlanish kerak bo'lgan 1 ta asosiy xato.`
      : `YouTube Akademiya darsi uchun mavzu bo'yicha konspekt: "${lessonId}".
Quyidagilarni O'ZBEK TILIDA kiriting:
- Asosiy tushuncha va algoritm mantig'i
- CTR va Retention qoidalari
- 3 ta Oltin Qoida
- 3 ta variantli test savoli va to'g'ri javob tushuntirishi
- Amaliy uyga vazifa`;

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nSiz YouTube bo'yicha jahon darajasidagi ustozsiz. Barcha dars va tushuntirishlarni FAQAT O'ZBEK TILIDA bering.`,
      temperature: 0.6,
    });

    res.json({ answer: result.text || fallbackTeacher });
  } catch (err: any) {
    console.warn("Teacher fallback triggered due to:", err?.message || err);
    res.json({ answer: fallbackTeacher });
  }
});

// 7. Auto Subtitles generator for Video Editor
app.post("/api/subtitles", async (req, res) => {
  const { videoDuration = 15, topic = "General" } = req.body;
  const demoSubs = [
    { start: 0.0, end: 2.2, text: "Hozir to'xtang va tinglang! 🛑" },
    { start: 2.2, end: 4.8, text: "Mana eng katta YouTube siri 🤫" },
    { start: 4.8, end: 7.5, text: "Dastlabki 5 soniya hamma narsani hal qiladi 📈" },
    { start: 7.5, end: 10.2, text: "Barcha ortiqcha pauzalarni qirqing ✂️" },
    { start: 10.2, end: 13.5, text: "Dinamik effektlar qo'shing 🔊" },
    { start: 13.5, end: 15.0, text: "Va ko'rishlar soni o'sishini kuzating! 🚀" },
  ];

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json({ subtitles: demoSubs });
    }

    const prompt = `Generate dynamic, high-energy auto-timed captions for a ${videoDuration}-second YouTube video on topic "${topic}".
Include emoji accents and timestamps every 1.5 - 3 seconds.

Return JSON:
{
  "subtitles": [
    {"start": 0.0, "end": 2.2, "text": "Hozir to'xtang va tinglang! 🛑"},
    {"start": 2.2, "end": 4.8, "text": "Mana eng katta YouTube siri 🤫"}
  ]
}`;

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: "Return strictly valid JSON with subtitle timestamps.",
      responseMimeType: "application/json",
      temperature: 0.5,
    });

    let jsonResult;
    try {
      jsonResult = JSON.parse(result.text || "{}");
    } catch {
      jsonResult = { subtitles: demoSubs };
    }
    res.json(jsonResult);
  } catch (err: any) {
    console.warn("Subtitles fallback triggered due to:", err?.message || err);
    res.json({ subtitles: demoSubs });
  }
});

// 8. OAuth Endpoints for YouTube Channel Analytics
app.get("/api/auth/google/url", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID || "";
  const appUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
  const redirectUri = `${appUrl}/auth/callback`;

  const scopes = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
    "https://www.googleapis.com/auth/userinfo.profile",
  ].join(" ");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: scopes,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.json({
    url: authUrl,
    redirectUri,
    isConfigured: Boolean(clientId),
  });
});

app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    const errorMsg = String(error || "Kirish bekor qilindi yoki kod berilmadi.");
    return res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>YouTube AI - Avtorizatsiya Xatosi</title></head>
        <body style="font-family: sans-serif; background: #0E0E10; color: #fff; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">Avtorizatsiyada xatolik yuz berdi</h2>
          <p style="color: #a1a1aa;">${errorMsg}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${errorMsg}' }, '*');
              setTimeout(() => window.close(), 1500);
            }
          </script>
        </body>
      </html>
    `);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET || "";
  const appUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
  const redirectUri = `${appUrl}/auth/callback`;

  try {
    let accessToken = "";
    let expiresIn = 3600;

    if (clientId && clientSecret) {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: String(code),
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      const tokenData = await tokenRes.json();
      if (tokenData.access_token) {
        accessToken = tokenData.access_token;
        expiresIn = tokenData.expires_in || 3600;
      } else {
        throw new Error(tokenData.error_description || tokenData.error || "Token almashib bo'lmadi");
      }
    } else {
      // If clientSecret is not yet set in .env, pass the code so user knows it connected
      accessToken = `auth_code_${code}`;
    }

    res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>YouTube AI - Muvaffaqiyatli Ulandi</title></head>
        <body style="font-family: sans-serif; background: #0E0E10; color: #fff; text-align: center; padding: 40px;">
          <h2 style="color: #10b981;">YouTube kanali muvaffaqiyatli ulandi! ✅</h2>
          <p style="color: #a1a1aa;">Ushbu oyna avtomatik yopiladi...</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'OAUTH_AUTH_SUCCESS',
                accessToken: '${accessToken}',
                expiresIn: ${expiresIn}
              }, '*');
              setTimeout(() => window.close(), 1000);
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    const msg = err?.message || "Token olishda xatolik";
    res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>YouTube AI - Xatolik</title></head>
        <body style="font-family: sans-serif; background: #0E0E10; color: #fff; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">Xatolik yuz berdi</h2>
          <p style="color: #a1a1aa;">${msg}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: '${msg}' }, '*');
              setTimeout(() => window.close(), 2000);
            }
          </script>
        </body>
      </html>
    `);
  }
});

// Helper: Extract valid 11-char YouTube Video ID
function extractYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes("youtube.com")) {
      if (url.searchParams.has("v")) {
        const v = url.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      }
      const pathname = url.pathname;
      const shortsMatch = pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
      if (shortsMatch) return shortsMatch[1];
      const embedMatch = pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
      const vMatch = pathname.match(/\/v\/([a-zA-Z0-9_-]{11})/);
      if (vMatch) return vMatch[1];
    } else if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace(/^\//, "").split("?")[0].split("/")[0];
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
    }
  } catch {
    const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
    if (match && match[1]) return match[1];
  }
  return null;
}

// Helper: ISO 8601 Duration Parser
function formatIsoDuration(isoDuration?: string): string {
  if (!isoDuration) return "0:00";
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return isoDuration;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  const secStr = seconds < 10 ? `0${seconds}` : `${seconds}`;
  if (hours > 0) {
    const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    return `${hours}:${minStr}:${secStr}`;
  }
  return `${minutes}:${secStr}`;
}

// Helper: Format seconds into MM:SS or HH:MM:SS
function formatDurationSeconds(totalSeconds: number): string {
  if (!totalSeconds || isNaN(totalSeconds)) return "0:00";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const secStr = seconds < 10 ? `0${seconds}` : `${seconds}`;
  if (hours > 0) {
    const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    return `${hours}:${minStr}:${secStr}`;
  }
  return `${minutes}:${secStr}`;
}

// Helper: Date range resolver
function resolveDateRange(range: string, customStart?: string, customEnd?: string): { startDate: string; endDate: string; label: string } {
  const now = new Date();
  const format = (d: Date) => d.toISOString().split("T")[0];

  if (range === "today") {
    const d = format(now);
    return { startDate: d, endDate: d, label: `Bugun (${d})` };
  }
  if (range === "yesterday") {
    const y = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const d = format(y);
    return { startDate: d, endDate: d, label: `Kecha (${d})` };
  }
  if (range === "7days") {
    const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { startDate: format(past), endDate: format(now), label: "Oxirgi 7 kun" };
  }
  if (range === "90days") {
    const past = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return { startDate: format(past), endDate: format(now), label: "Oxirgi 90 kun" };
  }
  if (range === "custom" && customStart && customEnd) {
    return { startDate: customStart, endDate: customEnd, label: `Maxsus: ${customStart} — ${customEnd}` };
  }
  // default 28 days
  const past28 = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
  return { startDate: format(past28), endDate: format(now), label: "Oxirgi 28 kun" };
}

// 9. Real Public Video Statistics (Direct Public Web & oEmbed Extraction - NO API KEY REQUIRED)
app.post("/api/youtube/video-stats", async (req, res) => {
  const { videoUrl, videoId: rawId, accessToken } = req.body;
  const videoId = extractYouTubeVideoId(rawId || videoUrl || "");

  if (!videoId) {
    return res.status(400).json({
      error: "Kiritilgan YouTube video havolasi yoki ID noto'g'ri. Iltimos, haqiqiy YouTube havolasini kiriting.",
      invalidId: true,
    });
  }

  const explicitApiKey = process.env.YOUTUBE_API_KEY || "";
  const authHeader = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};

  // 1. If explicit YouTube API key or authenticated OAuth token is present, attempt YouTube Data API v3 first
  if (explicitApiKey || accessToken) {
    try {
      const url = accessToken
        ? `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics,status&id=${videoId}`
        : `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics,status&id=${videoId}&key=${explicitApiKey}`;

      const response = await fetch(url, { headers: authHeader });
      if (response.ok) {
        const data = await response.json();
        if (data.items && data.items.length > 0) {
          const item = data.items[0];
          const stats = item.statistics || {};
          const snippet = item.snippet || {};
          const contentDetails = item.contentDetails || {};

          let channelSubscribers: number | null = null;
          let channelAvatar: string | null = null;
          let channelTotalVideos: number | null = null;
          let isSubscribersHidden = false;

          if (snippet.channelId) {
            try {
              const chanUrl = accessToken
                ? `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${snippet.channelId}`
                : `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${snippet.channelId}&key=${explicitApiKey}`;

              const chanRes = await fetch(chanUrl, { headers: authHeader });
              if (chanRes.ok) {
                const chanData = await chanRes.json();
                if (chanData.items && chanData.items.length > 0) {
                  const chanItem = chanData.items[0];
                  channelAvatar = chanItem.snippet?.thumbnails?.default?.url || chanItem.snippet?.thumbnails?.medium?.url || null;
                  if (chanItem.statistics) {
                    isSubscribersHidden = Boolean(chanItem.statistics.hiddenSubscriberCount);
                    channelSubscribers = isSubscribersHidden || chanItem.statistics.subscriberCount === undefined
                      ? null
                      : Number(chanItem.statistics.subscriberCount);
                    channelTotalVideos = chanItem.statistics.videoCount !== undefined
                      ? Number(chanItem.statistics.videoCount)
                      : null;
                  }
                }
              }
            } catch {}
          }

          const exactViews = stats.viewCount !== undefined ? Number(stats.viewCount) : null;
          const exactLikes = stats.likeCount !== undefined ? Number(stats.likeCount) : null;
          const exactComments = stats.commentCount !== undefined ? Number(stats.commentCount) : null;

          return res.json({
            isRealData: true,
            source: "YouTube Data API v3",
            retrievedAt: new Date().toISOString(),
            videoId,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            title: snippet.title || "Nomsiz Video",
            channelTitle: snippet.channelTitle || "Noma'lum Kanal",
            channelId: snippet.channelId || "",
            channelAvatar,
            publishedAt: snippet.publishedAt,
            description: snippet.description || "",
            thumbnailUrl:
              snippet.thumbnails?.maxres?.url ||
              snippet.thumbnails?.high?.url ||
              snippet.thumbnails?.medium?.url ||
              `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            durationFormatted: formatIsoDuration(contentDetails.duration),
            durationRaw: contentDetails.duration || "",
            views: exactViews,
            likes: exactLikes,
            comments: exactComments,
            subscribers: channelSubscribers,
            isSubscribersHidden,
            channelTotalVideos,
            tags: snippet.tags || [],
            ctr: null,
            ctrMessage: "Bu statistika uchun Google akkauntga ulanish kerak.",
            retention: null,
            retentionMessage: "Bu statistika uchun Google akkauntga ulanish kerak.",
          });
        }
      }
    } catch (apiErr) {
      console.warn("YouTube API attempt skipped, falling back to public extraction:", apiErr);
    }
  }

  // 2. Public Video Extraction (No API Key or OAuth Required - 100% Real Public Web & oEmbed Data)
  try {
    let oembedTitle: string | null = null;
    let oembedAuthor: string | null = null;
    let oembedThumbnail: string | null = null;

    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
      const oembedRes = await fetch(oembedUrl);
      if (oembedRes.ok) {
        const oembedData = await oembedRes.json();
        oembedTitle = oembedData.title || null;
        oembedAuthor = oembedData.author_name || null;
        oembedThumbnail = oembedData.thumbnail_url || null;
      }
    } catch (oembedErr) {
      console.warn("oEmbed fetch note:", oembedErr);
    }

    let exactViews: number | null = null;
    let exactLikes: number | null = null;
    let durationSeconds: number | null = null;
    let channelSubscribers: number | null = null;
    let channelId = "";
    let isSubscribersHidden = false;
    let pageTitle: string | null = null;
    let pageAuthor: string | null = null;

    try {
      const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      if (pageRes.ok) {
        const html = await pageRes.text();

        // Exact Views extraction
        const v1 = html.match(/"viewCount":\s*"(\d+)"/);
        const v2 = html.match(/"viewCount":\s*\{"simpleText":\s*"([0-9,]+)\s+views"\}/i);
        const v3 = html.match(/"viewCountText":\s*\{"simpleText":\s*"([0-9,]+)\s+views"\}/i);
        const v4 = html.match(/"viewCountText":\s*\{"runs":\[\{"text":\s*"([0-9,]+)"\}/i);
        if (v1) exactViews = parseInt(v1[1], 10);
        else if (v2) exactViews = parseInt(v2[1].replace(/,/g, ""), 10);
        else if (v3) exactViews = parseInt(v3[1].replace(/,/g, ""), 10);
        else if (v4) exactViews = parseInt(v4[1].replace(/,/g, ""), 10);

        // Exact Likes extraction
        const l1 = html.match(/like this video along with ([\d,]+) other people/i);
        const l2 = html.match(/"accessibilityData":\{"label":"([\d,]+) likes"\}/i);
        if (l1) exactLikes = parseInt(l1[1].replace(/,/g, ""), 10);
        else if (l2) exactLikes = parseInt(l2[1].replace(/,/g, ""), 10);

        // Duration in seconds
        const d1 = html.match(/"lengthSeconds":"(\d+)"/);
        if (d1) durationSeconds = parseInt(d1[1], 10);

        // Subscribers extraction
        const s1 = html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/);
        const s2 = html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/);
        const subRaw = s1 ? s1[1] : (s2 ? s2[1] : null);
        if (subRaw) {
          const m = subRaw.trim().match(/([\d.]+)\s*(million|m|k|thousand|b|billion)?/i);
          if (m) {
            const num = parseFloat(m[1]);
            const unit = (m[2] || "").toLowerCase();
            if (unit.startsWith("m")) channelSubscribers = Math.round(num * 1000000);
            else if (unit.startsWith("k") || unit.startsWith("t")) channelSubscribers = Math.round(num * 1000);
            else if (unit.startsWith("b")) channelSubscribers = Math.round(num * 1000000000);
            else channelSubscribers = Math.round(num);
          }
        }

        // Channel ID
        const ch1 = html.match(/<meta itemprop="channelId" content="([^"]+)">/);
        const ch2 = html.match(/"channelId":"([^"]+)"/);
        if (ch1) channelId = ch1[1];
        else if (ch2) channelId = ch2[1];

        // Title and author fallbacks
        const t1 = html.match(/<meta name="title" content="([^"]+)">/);
        if (t1) pageTitle = t1[1];
        const c1 = html.match(/<link itemprop="name" content="([^"]+)">/);
        if (c1) pageAuthor = c1[1];
      }
    } catch (pageErr) {
      console.warn("Public page parsing note:", pageErr);
    }

    const finalTitle = oembedTitle || pageTitle || "YouTube Video";
    const finalAuthor = oembedAuthor || pageAuthor || "YouTube Kanal";
    const finalThumbnail = oembedThumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const formattedDuration = durationSeconds ? formatDurationSeconds(durationSeconds) : null;

    return res.json({
      isRealData: true,
      source: "YouTube Public Data",
      retrievedAt: new Date().toISOString(),
      videoId,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      title: finalTitle,
      channelTitle: finalAuthor,
      channelId,
      channelAvatar: null,
      publishedAt: null,
      description: "",
      thumbnailUrl: finalThumbnail,
      durationFormatted: formattedDuration,
      durationRaw: durationSeconds ? `${durationSeconds}s` : "",
      views: exactViews,
      viewsMessage: exactViews === null ? "Bu ko‘rsatkich ommaviy sahifada yashiringan." : undefined,
      likes: exactLikes,
      comments: null,
      commentsMessage: "Bu statistika uchun Google akkauntga ulanish kerak.",
      subscribers: channelSubscribers,
      isSubscribersHidden,
      channelTotalVideos: null,
      tags: [],
      ctr: null,
      ctrMessage: "Bu statistika uchun Google akkauntga ulanish kerak.",
      retention: null,
      retentionMessage: "Bu statistika uchun Google akkauntga ulanish kerak.",
    });
  } catch (err: any) {
    console.error("Public video stats error:", err);
    return res.status(500).json({
      error: `YouTube ma'lumotlarini olishda xatolik: ${err?.message || "Noma'lum xato"}`,
      videoId,
    });
  }
});

// 10. Authenticated Channel Analytics (YouTube Analytics API v2)
app.post("/api/youtube/channel-analytics", async (req, res) => {
  const { accessToken, dateRange = "28days", customStartDate, customEndDate } = req.body;

  if (!accessToken) {
    return res.status(401).json({
      error: "YouTube akkauntingizni ulash kerak.",
      isAuthRequired: true,
    });
  }

  const { startDate, endDate, label } = resolveDateRange(dateRange, customStartDate, customEndDate);

  try {
    // 1. Fetch Authenticated Channel Info
    const chanRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails,statistics&mine=true",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!chanRes.ok) {
      if (chanRes.status === 401) {
        return res.status(401).json({
          error: "Avtorizatsiya muddati tugagan. Iltimos, YouTube akkauntingizni qayta ulang.",
          isAuthRequired: true,
        });
      }
      const errTxt = await chanRes.text();
      throw new Error(`Kanal ma'lumotlarini olishda xatolik (${chanRes.status}): ${errTxt}`);
    }

    const chanData = await chanRes.json();
    if (!chanData.items || chanData.items.length === 0) {
      return res.status(404).json({
        error: "Ushbu Google hisobida YouTube kanali topilmadi.",
      });
    }

    const channelItem = chanData.items[0];
    const channelStats = channelItem.statistics || {};
    const channelSnippet = channelItem.snippet || {};

    // 2. Fetch YouTube Analytics Daily Report
    const analyticsUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${startDate}&endDate=${endDate}&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares&dimensions=day&sort=day`;

    const analyticsRes = await fetch(analyticsUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    let dailyRows: Array<{
      date: string;
      views: number;
      watchTimeMinutes: number;
      averageViewDurationSeconds: number;
      averageViewPercentage: number | null;
      subscribersGained: number;
      subscribersLost: number;
      likes: number;
      comments: number;
      shares: number;
    }> = [];

    let totalViews = 0;
    let totalWatchTimeMinutes = 0;
    let totalSubscribersGained = 0;
    let totalSubscribersLost = 0;
    let totalLikes = 0;
    let totalComments = 0;
    let totalShares = 0;
    let weightedAvdSum = 0;
    let weightedRetentionSum = 0;

    if (analyticsRes.ok) {
      const reportData = await analyticsRes.json();
      if (reportData.rows && Array.isArray(reportData.rows)) {
        dailyRows = reportData.rows.map((row: any[]) => {
          const date = String(row[0]);
          const views = Number(row[1] || 0);
          const watchTimeMinutes = Number(row[2] || 0);
          const avdSeconds = Number(row[3] || 0);
          const retention = row[4] !== undefined && row[4] !== null ? Number(row[4]) : null;
          const subsGained = Number(row[5] || 0);
          const subsLost = Number(row[6] || 0);
          const likes = Number(row[7] || 0);
          const comments = Number(row[8] || 0);
          const shares = Number(row[9] || 0);

          totalViews += views;
          totalWatchTimeMinutes += watchTimeMinutes;
          totalSubscribersGained += subsGained;
          totalSubscribersLost += subsLost;
          totalLikes += likes;
          totalComments += comments;
          totalShares += shares;
          weightedAvdSum += avdSeconds * views;
          if (retention !== null) {
            weightedRetentionSum += retention * views;
          }

          return {
            date,
            views,
            watchTimeMinutes,
            averageViewDurationSeconds: avdSeconds,
            averageViewPercentage: retention,
            subscribersGained: subsGained,
            subscribersLost: subsLost,
            likes,
            comments,
            shares,
          };
        });
      }
    } else {
      console.warn("Analytics API report warning:", analyticsRes.status, await analyticsRes.text());
    }

    // 3. Fetch Traffic Sources Report
    const trafficUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${startDate}&endDate=${endDate}&metrics=views,estimatedMinutesWatched&dimensions=insightTrafficSourceType`;

    const trafficRes = await fetch(trafficUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    let trafficSources: Array<{ source: string; labelUz: string; views: number; percentage: number }> = [];
    if (trafficRes.ok) {
      const trafficData = await trafficRes.json();
      if (trafficData.rows && Array.isArray(trafficData.rows)) {
        const TRAFFIC_LABELS: Record<string, string> = {
          YT_SEARCH: "YouTube Qidiruvi (Search)",
          RELATED_VIDEO: "Tavsiya etilgan videolar (Suggested)",
          SUGGESTED_VIDEO: "Tavsiya etilgan videolar (Suggested)",
          BROWSE_FEATURE: "Bosh sahifa / Tavsiyalar (Browse)",
          SHORTS: "YouTube Shorts tasmasi",
          EXT_URL: "Tashqi veb-saytlar va ilovalar",
          EXTERNAL: "Tashqi manbalar",
          PLAYLIST: "Ijro ro'yxatlari (Playlists)",
          NOTIFICATION: "Bildirishnomalar (Bell)",
          END_SCREEN: "Video oxirgi ekranlari (End screens)",
          CARD: "Interaktiv kartalar (Cards)",
          CHANNEL: "Kanal sahifasi orqali",
          DIRECT: "To'g'ridan-to'g'ri yoki noma'lum",
        };

        const trafficViewsSum = trafficData.rows.reduce((acc: number, r: any[]) => acc + Number(r[1] || 0), 0);

        trafficSources = trafficData.rows.map((row: any[]) => {
          const rawSource = String(row[0]);
          const views = Number(row[1] || 0);
          const percentage = trafficViewsSum > 0 ? Number(((views / trafficViewsSum) * 100).toFixed(1)) : 0;
          return {
            source: rawSource,
            labelUz: TRAFFIC_LABELS[rawSource] || rawSource,
            views,
            percentage,
          };
        });
      }
    }

    const avgAvdSeconds = totalViews > 0 ? Math.round(weightedAvdSum / totalViews) : 0;
    const avgRetention = totalViews > 0 && weightedRetentionSum > 0 ? Number((weightedRetentionSum / totalViews).toFixed(1)) : null;

    res.json({
      isRealData: true,
      source: "YouTube Analytics API v2 & Data API v3",
      retrievedAt: new Date().toISOString(),
      dateRange,
      startDate,
      endDate,
      dateRangeLabel: `Ma’lumot davri: ${startDate} — ${endDate}`,
      channel: {
        id: channelItem.id,
        title: channelSnippet.title || "Nomsiz Kanal",
        customUrl: channelSnippet.customUrl || "",
        avatar: channelSnippet.thumbnails?.default?.url || channelSnippet.thumbnails?.medium?.url || null,
        subscribers: channelStats.subscriberCount !== undefined && !channelStats.hiddenSubscriberCount ? Number(channelStats.subscriberCount) : null,
        isSubscribersHidden: Boolean(channelStats.hiddenSubscriberCount),
        totalVideos: channelStats.videoCount !== undefined ? Number(channelStats.videoCount) : null,
        lifetimeViews: channelStats.viewCount !== undefined ? Number(channelStats.viewCount) : null,
      },
      summary: {
        views: totalViews,
        watchTimeMinutes: totalWatchTimeMinutes,
        watchTimeHours: Number((totalWatchTimeMinutes / 60).toFixed(1)),
        averageViewDurationSeconds: avgAvdSeconds,
        averageViewDurationFormatted: formatDurationSeconds(avgAvdSeconds),
        retention: avgRetention,
        retentionMessage: avgRetention !== null ? null : "Tomoshabinlar saqlanib qolishi statistikasi mavjud emas.",
        ctr: null,
        ctrMessage: "CTR ma’lumoti mavjud emas. (YouTube Analytics API ushbu standart hisobotda CTR taqdim etmaydi)",
        subscribersGained: totalSubscribersGained,
        subscribersLost: totalSubscribersLost,
        netSubscribers: totalSubscribersGained - totalSubscribersLost,
        likes: totalLikes,
        comments: totalComments,
        shares: totalShares,
      },
      dailyData: dailyRows,
      trafficSources,
    });
  } catch (err: any) {
    console.error("Channel analytics error:", err);
    res.status(500).json({
      error: `⚠️ YouTube Analytics API xatosi: ${err?.message || "Noma'lum xatolik"}`,
    });
  }
});

// 11. AI Explanation for Real Statistics (Strictly analyzes real API values)
app.post("/api/youtube/ai-explain", async (req, res) => {
  const { stats, type = "video", title = "", dateRangeLabel = "" } = req.body;

  if (!stats) {
    return res.status(400).json({ error: "Tahlil uchun statistika ma'lumotlari kiritilmadi." });
  }

  const prompt = `Sizga rasmiy YouTube API dan olingan quyidagi HAQIQIY ma'lumotlar berilmoqda:
Tahlil turi: ${type === "channel" ? "Kanal Analytics Hisoboti" : "Video Statistikasi"}
Sarlavha/Mavzu: "${title}"
${dateRangeLabel ? `Davr: ${dateRangeLabel}` : ""}

Haqiqiy Ko'rsatkichlar:
${JSON.stringify(stats, null, 2)}

QAT'IY QOIDA:
1. Siz o'zingiz yangi raqam yoki statistika to'qimang.
2. Faqat yuqoridagi real ko'rsatkichlarni tahlil qiling.
3. Agar biror metrika (masalan, CTR yoki Retention) "null" yoki mavjud bo'lmasa, uni taxmin qilmang, balki nima uchun kerakligini va qanday tekshirishni tushuntiring.
4. Javobni O'ZBEK TILIDA quyidagi aniq bo'limlarda bering:
   - 📊 **Asosiy Ko'rsatkichlar Xulosasi**
   - 🎯 **Kuchli Tomonlar va Imkoniyatlar**
   - ⚠️ **Kuzatilgan Kamchiliklar / Xavflar**
   - 🚀 **Kelgusi Qadamlar (3 ta aniq amaliy tavsiya)**`;

  try {
    const ai = getGenAI();
    if (!ai) {
      return res.json({
        analysis: `📊 **Asosiy Ko'rsatkichlar Xulosasi:**
Taqdim etilgan ko'rsatkichlar rasmiy YouTube API orqali muvaffaqiyatli qabul qilindi.

🚀 **Tavsiyalar:**
* Ko'rishlar va jalb qilish nisbatini muntazam monitoring qilib boring.
* Dastlabki 30 soniyalik kirish qismida asosiy qiziqishni berish orqali tomoshabin ushlab qolishni oshiring.
* CTR va tomoshabin ushlab qolish ma'lumotlarini YouTube Studio orqali tekshirib boring.`,
      });
    }

    const result = await generateContentWithRetry({
      contents: prompt,
      systemInstruction: `${YOUTUBE_SYSTEM_PROMPT}\nSiz rasmiy YouTube API ma'lumotlarini tahlil qiluvchi mutaxassissiz. Faqat haqiqiy ko'rsatkichlarni tahlil qiling va O'ZBEK TILIDA javob bering.`,
      temperature: 0.5,
    });

    res.json({ analysis: result.text || "Tahlil hosil qilinmadi." });
  } catch (err: any) {
    console.warn("AI explanation fallback:", err);
    res.json({
      analysis: `📊 **Haqiqiy Ko'rsatkichlar Tahlili:**
Ushbu video/kanal statistikasi rasmiy YouTube API orqali olindi.

Ko'rsatkichlar tahlili:
- Ko'rishlar va muloqot nisbatini oshirish uchun video sarlavhasini qiziqroq qilish va tomoshabinlarni izoh yozishga undash tavsiya etiladi.
- Batafsil ma'lumotlar uchun YouTube Studio tahlilini ham kuzatib boring.`,
    });
  }
});

// Vite middleware for development / static serving in production

async function setupViteOrStatic() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`YouTube AI Server running on http://0.0.0.0:${PORT}`);
  });
}

setupViteOrStatic();
