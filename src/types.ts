export type TabType =
  | "dashboard"
  | "chat"
  | "voice"
  | "analyzer"
  | "editor"
  | "analytics"
  | "seo"
  | "thumbnail"
  | "ideas"
  | "teacher"
  | "settings";

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  isVoice?: boolean;
}

export interface VideoMetadata {
  name: string;
  size: string;
  duration: number; // seconds
  resolution: string;
  type: string;
  url?: string;
  file?: File;
}

export interface SuggestedCut {
  timestamp: string;
  issue: string;
  fix: string;
}

export interface ShortsOpportunity {
  title: string;
  timestamp: string;
  hook: string;
  format: string;
}

export interface RealFrameItem {
  index: number;
  timestamp: number;
  formattedTime: string;
  dataUrl: string;
}

export interface VideoAnalysisTitles {
  bestTitle: string;
  alternativeTitle: string;
  curiosityTitle: string;
  shortsTitle: string;
}

export interface VideoAnalysisThumbnail {
  title?: string;
  text?: string;
  textColor?: string;
  prompt: string;
  composition: string;
  lightingStyle?: string;
  subjectRecreation?: string;
  palette?: string[];
  whyItClicks?: string;
  generatedImageUrl?: string;
}

export interface VideoAnalysisSeo {
  description: string;
  tags: string;
  keywords: string[];
  hashtags: string[];
}

export interface VideoAnalysisResult {
  // Real Content Detection (Content Reference)
  mainSubject?: string;
  mainAction?: string;
  importantObjects?: string[];
  location?: string;
  majorEvents?: string[];
  unexpectedMoments?: string;
  overallTopic?: string;
  visualTheme?: string;
  
  // Real Automatic Package
  titles?: VideoAnalysisTitles;
  thumbnail?: VideoAnalysisThumbnail;
  seo?: VideoAnalysisSeo;

  // Retention & Audit
  hookScore: number;
  verdict: string;
  hookAnalysis: string;
  retentionEstimate: string;
  strongMoments: string[];
  weakMoments: string[];
  suggestedCuts: SuggestedCut[];
  shortsOpportunities: ShortsOpportunity[];
  engagementTips: string[];
  aiEstimateNotice: string;
  rawAnalysis?: string;
}

export interface SubtitleItem {
  id: string;
  start: number;
  end: number;
  text: string;
}

export interface TitleItem {
  title: string;
  score: number;
  category: string;
  whyItWorks: string;
}

export interface HookItem {
  hook: string;
  retentionTactic: string;
}

export interface SeoResult {
  titles: TitleItem[];
  hooks: HookItem[];
  description: string;
  tags: string;
  keywords: string[];
  hashtags: string[];
}

export interface ThumbnailConcept {
  id?: string;
  title?: string;
  name?: string;
  textOverlay: string;
  textColor?: string;
  bgTheme?: string;
  focalSubject?: string;
  composition: string;
  whyItClicks?: string;
  aiImagePrompt?: string;
  colorPalette?: string[];
  facialExpression?: string;
  contrastScore?: number;
  abTestIdea?: string;
  promptDescription?: string;
}

export interface ScriptOutline {
  hook: string;
  intro: string;
  mainPoints: string[];
  climax: string;
  callToAction: string;
}

export interface VideoIdea {
  id?: string;
  title: string;
  format: string;
  viralityScore?: number;
  effort?: string;
  targetAudience: string;
  hook?: string;
  viralAngle?: string;
  hookScript?: string;
  outline?: string[];
  cta?: string;
  estimatedViewsPotential?: "High" | "Breakout" | "Evergreen";
  scriptOutline?: ScriptOutline;
}

export interface LessonSection {
  heading: string;
  content: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonPlan {
  id: string;
  title: string;
  category: string;
  summary: string;
  sections: LessonSection[];
  keyTakeaways: string[];
  quizQuestion?: QuizQuestion;
}

export interface TeacherLesson {
  id: string;
  title: string;
  category: string;
  duration: string;
  icon: string;
  summary: string;
  keyTakeaways: string[];
  proTip: string;
}

export interface RealVideoStats {
  isRealData: boolean;
  source: string;
  retrievedAt: string;
  videoId: string;
  videoUrl: string;
  title: string;
  channelTitle: string;
  channelId?: string;
  channelAvatar?: string | null;
  publishedAt?: string | null;
  description?: string;
  thumbnailUrl: string;
  durationFormatted?: string;
  durationRaw?: string;
  views: number | null;
  viewsMessage?: string;
  likes: number | null;
  comments: number | null;
  subscribers: number | null;
  isSubscribersHidden?: boolean;
  channelTotalVideos?: number | null;
  channelTotalViews?: number | null;
  tags?: string[];
  ctr: number | null;
  ctrMessage?: string;
  retention: number | null;
  retentionMessage?: string;
}

export interface DailyAnalyticsRow {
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
}

export interface TrafficSourceRow {
  source: string;
  labelUz: string;
  views: number;
  percentage: number;
}

export interface RealChannelAnalytics {
  isRealData: boolean;
  source: string;
  retrievedAt: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  channel: {
    id: string;
    title: string;
    customUrl?: string;
    avatar?: string | null;
    subscribers: number | null;
    isSubscribersHidden?: boolean;
    totalVideos: number | null;
    lifetimeViews: number | null;
  };
  summary: {
    views: number;
    watchTimeMinutes: number;
    watchTimeHours: number;
    averageViewDurationSeconds: number;
    averageViewDurationFormatted: string;
    retention: number | null;
    retentionMessage?: string | null;
    ctr: number | null;
    ctrMessage?: string | null;
    subscribersGained: number;
    subscribersLost: number;
    netSubscribers: number;
    likes: number;
    comments: number;
    shares: number;
  };
  dailyData: DailyAnalyticsRow[];
  trafficSources: TrafficSourceRow[];
}
