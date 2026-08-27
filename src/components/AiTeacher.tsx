import React, { useState } from "react";
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
  Flame,
  Award,
  Layers,
  Zap,
  ArrowRight,
  RefreshCw,
  PlayCircle,
  MessageSquare,
} from "lucide-react";
import confetti from "canvas-confetti";
import { LessonPlan } from "../types";
import { safeFetchJson } from "../utils/api";

export const AiTeacher: React.FC = () => {
  const [selectedTopic, setSelectedTopic] = useState("algorithm");
  const [userQuestion, setUserQuestion] = useState("");
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Interactive Quiz State
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const lessons: Record<string, LessonPlan> = {
    algorithm: {
      id: "algorithm",
      title: "YouTube Algoritmini Mukammal O‘rganish (2026)",
      category: "Algoritm Mexanikasi",
      summary: "YouTube videoni odamlarga shunchaki tavsiya qilmaydi — u tomoshabinning qoniqishiga (Viewer Satisfaction) qarab har bir insonga mos video topib beradi.",
      sections: [
        {
          heading: "2 Asosiy Ustun: CTR va AVD (Ushlab Qolish)",
          content: "CTR (Click-Through Rate) YouTube ga videongiz qiziqarli ko‘rinishini bildiradi. AVD (Average View Duration) va APV (Average Percentage Viewed) esa video va’dasini bajarganini ko‘rsatadi. 8% CTR va 65% tomosha davomiyligiga ega video 14% CTR va 20% davomiylikdagi videoni har doim ortda qoldiradi.",
        },
        {
          heading: "Bosh Sahifa (Browse) vs Tavsiya Qilinganlar (Suggested)",
          content: "Bosh sahifa trafigi tomoshabinning umumiy qiziqishlariga asoslanadi. Tavsiya etilgan videolar (Suggested) esa o‘xshash videolarning yonida chiqadi. Suggested trafigini oshirish uchun o‘z sohangizdagi ommabop videolarni topib, ulardan yaxshiroq va to‘liqroq davomini ishlang.",
        },
        {
          heading: "2026 Tomoshabin Qoniqishi Signallari",
          content: "YouTube videodan keyingi xatti-harakatlarni tahlil qiladi: Layk bosildimi, ulashildimi, izoh yozildimi yoki darhol boshqa video qidirildimi? Agar tomoshabin kanalingizdagi 2-3 ta videoni ketma-ket tomosha qilsa (Binge Session), kanalingiz reytingi keskin oshadi.",
        },
      ],
      keyTakeaways: [
        "Algoritm boti uchun emas, tirik tomoshabin uchun video yarating.",
        "Tomoshabin chiqib ketmasligi uchun dastlabki 5 soniyada video va’dasini bering.",
        "Keyingi videoga yo‘naltiruvchi yakuniy ekranlar (End Screens) tomosha vaqtini oshiradi.",
      ],
      quizQuestion: {
        question: "Uzoq muddatli barqaror o‘sish uchun YouTube algoritmi qaysi kombinatsiyani ko‘proq qo‘llab-quvvatlaydi?",
        options: [
          "18% CTR va 15% o‘rtacha tomosha davomiyligi (Clickbait)",
          "8% CTR va 65% o‘rtacha tomosha davomiyligi hamda ketma-ket ko‘rishlar",
          "2% CTR va 90% tomosha davomiyligi (Yaxshi video, yomon muqova)",
          "Kuniga 5 ta sifatsiz video yuklash",
        ],
        correctIndex: 1,
        explanation: "To‘g‘ri! YouTube qisqa muddatli aldovli clickbaitdan ko‘ra tomoshabinning uzoq qoniqishi va tomosha sessiyasini birinchi o‘ringa qo‘yadi.",
      },
    },
    retention: {
      id: "retention",
      title: "Ushlab Qolish (Retention) Psixologiyasi va Montaj Sur’ati",
      category: "Kontent Ishlab Chiqarish",
      summary: "Videodagi keraksiz pauzalarni yo‘qotish, dastlabki ilgakni o‘rnatish va video davomida qiziqish halqalarini (Curiosity Loops) ushlab turish usullari.",
      sections: [
        {
          heading: "Hal qiluvchi dastlabki 30 soniya",
          content: "Agar videoni salomlashish, kanal logotipi yoki uzoq kirish so‘zlari bilan boshlasangiz, tomoshabinlarning 40% dan ortig‘i dastlabki 30 soniyada videoni tark etadi. To‘g‘ridan-to‘g‘ri asosiy mavzudan boshlang.",
        },
        {
          heading: "Qiziqish zanjiri va Mikrosur’at",
          content: "Asosiy savolga birdan javob bermang. Video davomida kichik qiziqarli bosqichlar yarating va eng qiziqarli nuqtani 80-85% qismiga joylashtiring.",
        },
        {
          heading: "Ovoz dizayni — Diqqatni yangilovchi qurol",
          content: "Faqat kadr almashishi yetarli emas. Har 4-7 soniyada yengil ovoz effektlari (whoosh, risers, pop) tomoshabin diqqatini qayta faollashtiradi.",
        },
      ],
      keyTakeaways: [
        "Kanalingizning uzoq logo animatsiyasini butunlay olib tashlang.",
        "0.3 soniyadan uzun bo‘lgan jimliklarni montajda qirqib tashlang.",
        "Eng qimmatli ma’lumotni 80% qismida bering va tezda harakatga chaqiring.",
      ],
      quizQuestion: {
        question: "Dastlabki 15 soniyada tomoshabinlar videoni tark etishining asosiy sababi nima?",
        options: [
          "Video sifati 4K emas, 1080p bo‘lgani",
          "Muallif va’dani boshlash o‘rniga salomlashish va logotipga vaqt sarflagani",
          "Videoda fon musiqasi yo‘qligi",
          "Video nomi juda qisqa bo‘lgani",
        ],
        correctIndex: 1,
        explanation: "To‘g‘ri! Bugungi tomoshabinlar kirish so‘zlariga vaqt ajratmaydi. Video darhol asosiy va’dadan boshlanishi shart.",
      },
    },
    monetization: {
      id: "monetization",
      title: "YouTube Monetizatsiyasi va Daromadni 5x Oshirish",
      category: "Biznes va Daromad",
      summary: "AdSense nega professional yutuber daromadining faqat 15% ini tashkil qilishi va homiylik, mahsulotlar orqali daromadni oshirish sirlari.",
      sections: [
        {
          heading: "YouTube Partner Program (YPP) Talablari",
          content: "Oxirgi 12 oyda 1,000 obunachi va 4,000 soat haqiqiy tomosha vaqti YOKI oxirgi 90 kunda 1,000 obunachi va 10 million Shorts ko‘rishlar soni talab qilinadi.",
        },
        {
          heading: "CPM vs RPM Farqi",
          content: "CPM — reklama beruvchi 1000 ta reklama ko‘rsatilishi uchun YouTube ga to‘laydigan summa. RPM (Revenue Per Mille) — YouTube ning 45% ulushi va bepul ko‘rishlar chegirilgandan keyin sizning cho‘ntagingizga tushadigan sof 1000 ko‘rish uchun daromad.",
        },
        {
          heading: "Yutuberning daromad pog‘onalari",
          content: "1-bosqich: Google AdSense ($1-$10 RPM). 2-bosqich: Brend integratsiyalari ($20-$50). 3-bosqich: Konsalting, raqamli xizmatlar va shaxsiy mahsulotlar ($100+ samarali RPM).",
        },
      ],
      keyTakeaways: [
        "Moliya, IT va Biznes yo‘nalishlarida RPM o‘yin va ko‘ngilochar kanallardan 5 barobar yuqori.",
        "Hech qachon faqat 1 ta homiyga tayanmang; ko‘p manbali daromad quring.",
        "Auditoriyangiz bilan to‘g‘ridan-to‘g‘ri aloqa uchun Telegram yoki email ro‘yxat yarating.",
      ],
      quizQuestion: {
        question: "CPM va RPM o‘rtasidagi asosiy farq nima?",
        options: [
          "CPM Shorts uchun, RPM esa uzun videolar uchun ishlatiladi",
          "CPM reklama beruvchi narxi; RPM esa muallifga tushadigan sof 1,000 ko‘rish daromadi",
          "Ular mutlaqo bir xil tushunchalar",
          "RPM YouTube o‘z ulushini olishidan oldingi daromad",
        ],
        correctIndex: 1,
        explanation: "To‘g‘ri! RPM — barcha chegirmalardan so‘ng sizga to‘lanadigan haqiqiy sof daromad ko‘rsatkichidir.",
      },
    },
    shorts: {
      id: "shorts",
      title: "YouTube Shorts vs Katta Video: Gibrid Strategiya",
      category: "Format Strategiyasi",
      summary: "Shorts orqali tezkor yangi obunachilar to‘plash va ularni uzoq tahliliy videolarga yo‘naltirish mexanikasi.",
      sections: [
        {
          heading: "Shorts Algoritmi Metriklari",
          content: "Shorts da CTR ishlamaydi. Eng muhim metrik — 'Viewed vs Swiped Away' (Tomosha qilindi / O‘tkazib yuborildi) nisbati (75%+ bo‘lishi kerak) va takroriy tomoshalar bilan 110%+ davomiylik.",
        },
        {
          heading: "Tegishli Video (Related Video) Imkoniyati",
          content: "YouTube Studio dagi 'Related Video' tugmasi orqali Shorts videongizdan yuz minglab tomoshabinlarni to‘g‘ridan-to‘g‘ri to‘liq katta videongizga yo‘naltiring.",
        },
      ],
      keyTakeaways: [
        "Cheksiz aylanma (Seamless Loop) hosil qilib videoni bir necha marta ko‘rishga undash.",
        "Shortslardan asosiy katta videolaringiz uchun anons sifatida foydalaning.",
      ],
      quizQuestion: {
        question: "YouTube Shorts algoritmida CTR o‘rnini qaysi metrika egallaydi?",
        options: [
          "Izohlar soni",
          "Viewed vs Swiped Away (Tomosha qilindi yoki o‘tkazib yuborildi) nisbati",
          "Video piksellar soni",
          "Qo‘llanilgan hashtaglar soni",
        ],
        correctIndex: 1,
        explanation: "To‘g‘ri! Shorts lentasida tomoshabinning videoda to‘xtab qolgani yoki darhol surib yuborgani asosiy mezon hisoblanadi.",
      },
    },
  };

  const currentLesson = lessons[selectedTopic] || lessons.algorithm;

  const handleAskTeacher = async () => {
    if (!userQuestion.trim()) return;
    setLoadingLesson(true);
    setErrorMessage(null);

    try {
      const res = await safeFetchJson<any>("/api/teacher", {
        method: "POST",
        body: JSON.stringify({
          topic: selectedTopic,
          question: userQuestion,
        }),
      });

      const data = res.data || {};
      if (!res.ok) {
        if (data.isLimit || res.status === 429) {
          setErrorMessage("Bepul AI limiti tugagan. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else if (data.isBusy || res.status === 503) {
          setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
        } else {
          setErrorMessage(data.error || "Ustozga savol berishda xatolik.");
        }
        return;
      }

      setAiAnswer(data.answer);
    } catch {
      setErrorMessage("Google AI hozir band. Iltimos, birozdan keyin qayta urinib ko‘ring.");
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleSelectTopic = (key: string) => {
    setSelectedTopic(key);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setAiAnswer(null);
  };

  const submitQuiz = () => {
    if (quizAnswer === null) return;
    setQuizSubmitted(true);
    if (quizAnswer === currentLesson.quizQuestion?.correctIndex) {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-lg bg-[#0E0E10] border border-zinc-800 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              YouTube AI Mualliflik Akademiyasi
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Algoritm, ushlab qolish psixologiyasi, monetizatsiya va Shorts qonun-qoidalarini interaktiv testlar bilan o‘rganing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded font-bold">
            🎓 Bepul Algoritm Darsligi
          </span>
          <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
            O‘ZBEK TILIDA
          </span>
        </div>
      </div>

      {/* Module Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: "algorithm", label: "Algoritm Mexanikasi", icon: TrendingUp },
          { key: "retention", label: "Ushlab Qolish Psixologiyasi", icon: Flame },
          { key: "monetization", label: "Monetizatsiya va Daromad", icon: Award },
          { key: "shorts", label: "Shorts vs Katta Videolar", icon: Zap },
        ].map((mod) => {
          const Icon = mod.icon;
          const isActive = selectedTopic === mod.key;
          return (
            <button
              key={mod.key}
              onClick={() => handleSelectTopic(mod.key)}
              className={`p-3.5 rounded-lg border text-left flex items-center gap-3 transition-all cursor-pointer ${
                isActive
                  ? "bg-purple-950/30 border-purple-500 text-white shadow-lg shadow-purple-900/20"
                  : "bg-[#0E0E10] border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
              }`}
            >
              <div
                className={`p-1.5 rounded ${
                  isActive ? "bg-purple-600 text-white" : "bg-zinc-900 text-zinc-400"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold font-mono">{mod.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Lesson Content & Interactive Quiz */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Deep-Dive Lesson (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-5">
            <div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 font-mono font-bold uppercase border border-purple-500/20">
                {currentLesson.category}
              </span>
              <h3 className="text-lg font-black text-white mt-2 tracking-tight">
                {currentLesson.title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-300 mt-2 p-3 rounded bg-zinc-900 border border-zinc-800 leading-relaxed font-medium">
                💡 <strong>Asosiy qoida: </strong>
                {currentLesson.summary}
              </p>
            </div>

            {/* Sections */}
            <div className="space-y-4">
              {currentLesson.sections.map((sec, idx) => (
                <div key={idx} className="space-y-1.5">
                  <h4 className="font-bold text-xs sm:text-sm text-white flex items-center gap-2 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
                    <span>{sec.heading}</span>
                  </h4>
                  <p className="text-xs text-zinc-300 leading-relaxed pl-3.5 border-l border-zinc-800">
                    {sec.content}
                  </p>
                </div>
              ))}
            </div>

            {/* Key Takeaways */}
            <div className="p-4 rounded bg-purple-950/20 border border-purple-500/20 space-y-2">
              <h5 className="font-bold text-xs text-purple-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Yutuber Uchun Amaliy Qoidalar</span>
              </h5>
              <ul className="space-y-1.5 text-xs text-zinc-200">
                {currentLesson.keyTakeaways.map((takeaway, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-purple-400 font-bold">•</span>
                    <span>{takeaway}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: Interactive Quiz & Ask Gemini Teacher (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Interactive Quiz Card */}
          {currentLesson.quizQuestion && (
            <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-amber-400" />
                  <span>Bilimni Sinash Testi</span>
                </h4>
                <span className="text-[10px] text-zinc-400 font-mono">1 ta savol</span>
              </div>

              <p className="text-xs font-semibold text-white leading-snug">
                {currentLesson.quizQuestion.question}
              </p>

              <div className="space-y-2">
                {currentLesson.quizQuestion.options.map((opt, idx) => {
                  let btnStyle = "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700";
                  if (quizSubmitted) {
                    if (idx === currentLesson.quizQuestion?.correctIndex) {
                      btnStyle = "bg-emerald-950/60 border-emerald-500 text-emerald-200 font-bold";
                    } else if (quizAnswer === idx) {
                      btnStyle = "bg-rose-950/60 border-rose-500 text-rose-200";
                    }
                  } else if (quizAnswer === idx) {
                    btnStyle = "bg-purple-900/30 border-purple-500 text-white";
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => !quizSubmitted && setQuizAnswer(idx)}
                      disabled={quizSubmitted}
                      className={`w-full p-2.5 rounded border text-xs text-left transition-all flex items-start gap-2 cursor-pointer ${btnStyle}`}
                    >
                      <span className="font-mono font-bold text-zinc-500 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {!quizSubmitted ? (
                <button
                  onClick={submitQuiz}
                  disabled={quizAnswer === null}
                  className="w-full py-2 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Javobni tekshirish</span>
                </button>
              ) : (
                <div className="p-3 rounded bg-zinc-900 border border-zinc-800 text-xs space-y-1">
                  <p
                    className={`font-bold ${
                      quizAnswer === currentLesson.quizQuestion.correctIndex
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {quizAnswer === currentLesson.quizQuestion.correctIndex
                      ? "🎉 Barakalla! To‘g‘ri javob."
                      : "❌ Noto‘g‘ri javob."}
                  </p>
                  <p className="text-zinc-300">{currentLesson.quizQuestion.explanation}</p>
                </div>
              )}
            </div>
          )}

          {/* Ask the AI Teacher Custom Questions */}
          <div className="p-5 rounded-lg bg-[#0E0E10] border border-zinc-800 space-y-3">
            <h4 className="font-bold text-xs text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>AI Ustozdan Istalgan Savolni So‘rang</span>
            </h4>

            <div className="space-y-2">
              <textarea
                rows={2}
                value={userQuestion}
                onChange={(e) => setUserQuestion(e.target.value)}
                placeholder="Masalan: Agar kanalda 500 ta obunachi bo‘lsa, video necha daqiqa bo‘lishi kerak?"
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-purple-500 resize-none"
              />
              <button
                id="ask-teacher-btn"
                onClick={handleAskTeacher}
                disabled={loadingLesson || !userQuestion.trim()}
                className="w-full py-2 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-900/20 cursor-pointer"
              >
                {loadingLesson ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>Ustoz javob tayyorlamoqda...</span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>AI Ustoz Maslahatini Olish</span>
                  </>
                )}
              </button>
            </div>

            {aiAnswer && (
              <div className="p-3 rounded bg-purple-950/20 border border-purple-500/30 text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed">
                <strong className="text-purple-300 block mb-1 font-mono">Ustoz Javobi:</strong>
                {aiAnswer}
              </div>
            )}

            {errorMessage && (
              <div className="p-2.5 rounded bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
                <span>{errorMessage}</span>
                <button
                  onClick={handleAskTeacher}
                  className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Qayta urinish</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
