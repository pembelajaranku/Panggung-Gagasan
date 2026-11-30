export type ScreenId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type LampStatus = "ok" | "half" | "no";

export type LampKey = "tesis" | "argumen" | "penegasan" | "efektif" | "baku";

export interface TopicExample {
  tesis: string;
  argumen1: string;
  argumen2: string;
  penegasan: string;
}

export interface TopicItem {
  id: string;
  emoji: string;
  nama: string;
  petunjuk: string;
  accentBg: string;
  accentBorder: string;
  example: TopicExample;
}

export interface NonStandardMatch {
  wrong: string;
  correct: string;
}

export interface LampResult {
  key: LampKey;
  index: number;
  label: string;
  status: LampStatus;
  detail: string;
  saran: string;
  scaffoldingSteps: string[];
  contohKalimat: string;
  kataPerbaikan: NonStandardMatch[];
}

export interface TranscriptToken {
  text: string;
  kind: "normal" | "thesis" | "arg" | "close" | "bad";
  suggestion?: string;
}

export interface AssessmentResult {
  tanggal: string;
  transkrip: string;
  jumlahKata: number;
  durasi: number;
  lamps: LampResult[];
  total: number;
  metCount: number;
  halfCount: number;
  prioritas: number;
  tokens: TranscriptToken[];
}

export interface AppreciationTier {
  metCount: number;
  title: string;
  subtitle: string;
  cheerfulMessage: string;
  imagePath: string | null;
  imageAlt: string;
  bannerBg: string;
  accentColor: string;
  starsCount: number;
  hasConfetti: boolean;
}
