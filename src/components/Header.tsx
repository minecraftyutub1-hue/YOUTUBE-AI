import React from "react";
import {
  Menu,
  Sparkles,
  Mic,
  Scissors,
  Search,
  Settings as SettingsIcon,
} from "lucide-react";
import { TabType } from "../types";

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  onMenuToggle?: () => void;
  toggleSidebar?: () => void;
}

const TAB_TITLES: Record<TabType, { title: string; subtitle: string }> = {
  dashboard: { title: "Boshqaruv Paneli", subtitle: "YouTube rivojlanish va tahlil markazi" },
  chat: { title: "AI Suhbat", subtitle: "Gemini YouTube strategik maslahatchisi" },
  voice: { title: "Ovozli AI", subtitle: "Mikrofon orqali jonli ovozli maslahat" },
  analyzer: { title: "Video Tahlilchi", subtitle: "Ilgak bali, ushlab qolish va montaj tavsiyalari" },
  editor: { title: "AI Video Montaj", subtitle: "Qirqish, 9:16 Shorts formati, subtitrlar va eksport" },
  analytics: { title: "YouTube Statistika", subtitle: "Ko‘rishlar, CTR va faollik ko‘rsatkichlari" },
  seo: { title: "Nomi & SEO", subtitle: "10 ta yuqori CTR nom, tavsif va teglar" },
  thumbnail: { title: "Miniatyura AI", subtitle: "3 so‘zli jozibador miniatyura studiyasi" },
  ideas: { title: "Video G‘oyalar", subtitle: "Viral Shorts va to‘liq ssenariylar" },
  teacher: { title: "AI Ustoz", subtitle: "YouTube o‘sish akademiyasi va master-klass" },
  settings: { title: "Sozlamalar", subtitle: "Til, ovoz, bepul Gemini va tizim nazorati" },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onMenuToggle,
  toggleSidebar,
}) => {
  const handleToggle = onMenuToggle || toggleSidebar || (() => {});
  const current = TAB_TITLES[activeTab] || { title: "YouTube AI", subtitle: "" };

  return (
    <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-3 sm:px-6 bg-[#0E0E10] shrink-0">
      {/* Left: Menu toggle + Status indicator */}
      <div className="flex items-center gap-2 sm:gap-4">
        <button
          id="mobile-menu-btn"
          onClick={handleToggle}
          className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-zinc-800 lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-[11px] font-bold text-white uppercase tracking-wider">
            {current.title}
          </span>
          <div className="h-3.5 w-px bg-zinc-800 hidden sm:block"></div>
          <div className="hidden md:flex items-center gap-1.5">
            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-semibold">
              AI suhbat — O‘ZBEKCHA
            </span>
            <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-semibold">
              YouTube SEO — ENGLISH
            </span>
          </div>
        </div>
      </div>

      {/* Right: Quick action buttons & Download button */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          id="header-voice-btn"
          onClick={() => setActiveTab("voice")}
          className={`px-2.5 sm:px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "voice"
              ? "bg-zinc-800 text-white border border-zinc-700"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <Mic className="w-3.5 h-3.5 text-red-400" />
          <span className="hidden xs:inline">Ovozli AI</span>
        </button>

        <button
          id="header-settings-btn"
          onClick={() => setActiveTab("settings")}
          className={`p-1.5 sm:px-2.5 sm:py-1 rounded text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === "settings"
              ? "bg-zinc-800 text-white border border-zinc-700"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
          title="Sozlamalar"
        >
          <SettingsIcon className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden md:inline">Sozlamalar</span>
        </button>

        <button
          id="header-download-btn"
          onClick={() => setActiveTab("editor")}
          className="bg-red-600 hover:bg-red-500 text-white text-xs px-3 sm:px-3.5 py-1.5 rounded font-medium shadow-lg shadow-red-900/20 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Scissors className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">AI MONTAJ</span>
          <span className="sm:hidden">MONTAJ</span>
        </button>
      </div>
    </header>
  );
};

