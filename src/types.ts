export type WorkId = "dongbaek" | "honggildong";

export type CharacterId =
  | "jeomsuni"
  | "na"
  | "honggildong"
  | "hongpanseo"
  | "choran";

export type BottomTab = "bookshelf" | "journal" | "teacher";

export type ActiveScreen =
  | { type: "home" }
  | { type: "character_select"; workId: WorkId }
  | { type: "chat"; workId: WorkId; characterId: CharacterId }
  | {
      type: "compare";
      workId: WorkId;
      characterIds: CharacterId[];
    }
  | { type: "journal" }
  | { type: "teacher_analytics" };

export interface StudentProfile {
  studentId: string;
  grade: number;
  classNumber: number;
  name: string;
  studentLabel: string;
}

export interface EssayEntry {
  id: string;
  workId: WorkId;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ThemeConfig {
  id: "home" | WorkId;
  bg: string;
  text: string;
  subtext: string;
  accent: string;
  light: string;
  border: string;
  cardBg: string;
  topDecor?: "scallop" | "wave";
}

export interface WorkDefinition {
  id: WorkId;
  semesterLabel: string;
  title: string;
  author: string;
  charactersSummary: string;
  questionHint: string;
  defaultLocked: boolean;
}

export interface CharacterDefinition {
  id: CharacterId;
  workId: WorkId;
  name: string;
  avatarChar: string;
  shortIntro: string;
  greetingLine: string;
  starterQuestions: string[];
  eraStyle: string;
  baseInfo: string;
}

export interface ChatMessage {
  id: string;
  workId: WorkId;
  characterId: CharacterId;
  role: "student" | "character";
  text: string;
  createdAt: string;
  status?: "grounded" | "not_in_text";
  evidenceQuote?: string;
  evidenceVerified?: boolean;
  reported?: boolean;
}

export interface ReflectionNote {
  questionId: string;
  evidenceText: string;
  inferenceText: string;
  updatedAt: string;
}

export interface ReportItem {
  id: string;
  workId: WorkId;
  workTitle: string;
  characterId: CharacterId;
  characterName: string;
  questionText: string;
  answerText: string;
  evidenceQuote?: string;
  reportedAt: string;
}

export interface ComparisonAnswer {
  characterId: CharacterId;
  answer: string;
  status: "grounded" | "not_in_text";
  evidenceQuote: string;
  evidenceVerified: boolean;
  reported?: boolean;
}

export interface ComparisonEntry {
  id: string;
  workId: WorkId;
  characterIds: CharacterId[];
  questionText: string;
  answers: ComparisonAnswer[];
  similarityText: string;
  differenceText: string;
  createdAt: string;
  updatedAt: string;
}

export type EmotionStickerId =
  | "seounham"
  | "bukkeureoum"
  | "hwanam"
  | "eogulham"
  | "geurium"
  | "duryeoum"
  | "oeroum"
  | "ppudeutham";

export interface EmotionStickerNote {
  id: string;
  workId: WorkId;
  characterId: CharacterId;
  stickers: EmotionStickerId[];
  evidenceText: string;
  reasonText: string;
  createdAt: string;
  updatedAt: string;
}

export type TeacherQuestionTopic = "general" | WorkId;

export interface TeacherQuestion {
  id: string;
  clientId: string;
  grade?: number;
  classNumber?: number;
  name?: string;
  studentLabel: string;
  topic: TeacherQuestionTopic;
  questionText: string;
  teacherReply: string;
  status: "pending" | "answered";
  createdAt: string;
  repliedAt?: string;
}

export interface ClassroomStudentRecord {
  clientId: string;
  grade?: number;
  classNumber?: number;
  name?: string;
  studentLabel: string;
  updatedAt: string;
  lastLoginAt?: string;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  stickers: EmotionStickerNote[];
  reflections: Record<string, ReflectionNote>;
  essays: EssayEntry[];
  reports: ReportItem[];
}
