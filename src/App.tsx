import React, { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { Dashboard } from "./components/Dashboard";
import { AiChat } from "./components/AiChat";
import { VoiceChat } from "./components/VoiceChat";
import { VideoAnalyzer } from "./components/VideoAnalyzer";
import { VideoEditor } from "./components/VideoEditor";
import { Analytics } from "./components/Analytics";
import { TitleAndSeo } from "./components/TitleAndSeo";
import { ThumbnailAi } from "./components/ThumbnailAi";
import { VideoIdeas } from "./components/VideoIdeas";
import { AiTeacher } from "./components/AiTeacher";
import { Settings } from "./components/Settings";
import { TabType, VideoMetadata } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // State to pass uploaded video from Analyzer to Editor
  const [sharedVideoUrl, setSharedVideoUrl] = useState<string | null>(null);
  const [sharedVideoMetadata, setSharedVideoMetadata] = useState<VideoMetadata | null>(null);

  const handleSendToEditor = (url: string, meta: VideoMetadata) => {
    setSharedVideoUrl(url);
    setSharedVideoMetadata(meta);
    setActiveTab("editor");
  };

  return (
    <div className="flex h-screen bg-[#0A0A0B] text-zinc-300 overflow-hidden font-sans antialiased selection:bg-red-500 selection:text-white">
      {/* Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {/* Main App Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {activeTab === "dashboard" && <Dashboard setActiveTab={setActiveTab} />}
          {activeTab === "chat" && <AiChat />}
          {activeTab === "voice" && <VoiceChat />}
          {activeTab === "analyzer" && (
            <VideoAnalyzer
              setActiveTab={setActiveTab}
              onSendToEditor={handleSendToEditor}
            />
          )}
          {activeTab === "editor" && (
            <VideoEditor
              initialVideoUrl={sharedVideoUrl}
              initialMetadata={sharedVideoMetadata}
            />
          )}
          {activeTab === "analytics" && <Analytics />}
          {activeTab === "seo" && <TitleAndSeo />}
          {activeTab === "thumbnail" && <ThumbnailAi />}
          {activeTab === "ideas" && <VideoIdeas setActiveTab={setActiveTab} />}
          {activeTab === "teacher" && <AiTeacher />}
          {activeTab === "settings" && <Settings />}
        </main>
      </div>
    </div>
  );
}

