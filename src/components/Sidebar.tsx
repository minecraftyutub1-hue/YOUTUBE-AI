import React from "react";
import {
  LayoutDashboard,
  MessageSquare,
  Mic,
  Video,
  Scissors,
  BarChart3,
  Search,
  Image as ImageIcon,
  Sparkles,
  GraduationCap,
  Settings as SettingsIcon,
  X,
} from "lucide-react";
import { TabType } from "../types";

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  mobileOpen,
  setMobileOpen,
  isOpen,
  setIsOpen,
}) => {
  const openState = mobileOpen !== undefined ? mobileOpen : (isOpen || false);
  const handleSetOpen = (open: boolean) => {
    if (setMobileOpen) setMobileOpen(open);
    if (setIsOpen) setIsOpen(open);
  };

  const studioItems: { id: TabType; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: "dashboard", label: "Boshqaruv Paneli", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "chat", label: "AI Suhbat", icon: <MessageSquare className="w-4 h-4" /> },
    { id: "voice", label: "Ovozli AI", icon: <Mic className="w-4 h-4" />, badge: "JONLI" },
    { id: "analyzer", label: "Video Tahlilchi", icon: <Video className="w-4 h-4" /> },
    { id: "editor", label: "AI Video Montaj", icon: <Scissors className="w-4 h-4" /> },
    { id: "analytics", label: "YouTube Statistika", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const growthItems: { id: TabType; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: "seo", label: "Nomi & SEO", icon: <Search className="w-4 h-4" />, badge: "ENG" },
    { id: "thumbnail", label: "Miniatyura AI", icon: <ImageIcon className="w-4 h-4" />, badge: "PROMPT" },
    { id: "ideas", label: "Video G‘oyalar", icon: <Sparkles className="w-4 h-4" /> },
    { id: "teacher", label: "AI Ustoz", icon: <GraduationCap className="w-4 h-4" /> },
    { id: "settings", label: "Sozlamalar", icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  const renderNavGroup = (items: typeof studioItems) => {
    return items.map((item) => {
      const isActive = activeTab === item.id;
      return (
        <button
          key={item.id}
          id={`nav-item-${item.id}`}
          onClick={() => {
            setActiveTab(item.id);
            handleSetOpen(false);
          }}
          className={`w-full flex items-center justify-between px-4 py-2 text-sm transition-colors cursor-pointer ${
            isActive
              ? "text-white bg-zinc-800/50 border-r-2 border-red-500 font-medium"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 font-normal"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className={isActive ? "text-red-500" : item.id === "voice" ? "text-red-400" : "text-zinc-400"}>
              {item.icon}
            </span>
            <span className={item.id === "voice" && !isActive ? "text-red-400 font-medium" : ""}>
              {item.label}
            </span>
          </div>
          {item.badge && (
            <span className="text-[9px] bg-red-500/10 text-red-400 px-1 py-0.5 rounded font-mono font-bold tracking-wider">
              {item.badge}
            </span>
          )}
        </button>
      );
    });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {openState && (
        <div
          id="sidebar-backdrop"
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => handleSetOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="main-sidebar"
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 w-56 bg-[#0A0A0B] border-r border-zinc-800 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 shrink-0 ${
          openState ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-red-600 rounded flex items-center justify-center shadow-md shadow-red-600/30">
              <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[7px] border-l-white border-b-[4px] border-b-transparent ml-0.5"></div>
            </div>
            <h1 className="text-white font-bold tracking-tighter text-lg">YOUTUBE AI</h1>
          </div>
          <button
            id="close-sidebar-btn"
            onClick={() => handleSetOpen(false)}
            className="lg:hidden p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {/* Studio Section */}
          <div className="px-4 mb-2 text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
            Video Studiya
          </div>
          <div className="space-y-0.5">
            {renderNavGroup(studioItems)}
          </div>

          {/* Growth Section */}
          <div className="px-4 mt-6 mb-2 text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
            O‘sish & SEO
          </div>
          <div className="space-y-0.5">
            {renderNavGroup(growthItems)}
          </div>
        </nav>

        {/* Free Tier Footer */}
        <div className="p-4 border-t border-zinc-800 bg-[#0A0A0B]">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[10px] mb-1 font-mono">
              <span className="text-zinc-300 font-semibold">BEPUL GEMINI TIER</span>
              <span className="text-emerald-400 font-bold">Faol</span>
            </div>
            <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 w-full rounded-full animate-pulse"></div>
            </div>
            <p className="text-[9px] text-zinc-500 mt-2">Hech qanday to‘lov talab etilmaydi</p>
          </div>
        </div>
      </aside>
    </>
  );
};

