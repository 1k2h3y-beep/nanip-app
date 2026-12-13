import { getDefaultWorkText } from "../data/texts";
import type {
  CharacterId,
  ChatMessage,
  ClassroomStudentRecord,
  ComparisonEntry,
  EmotionStickerNote,
  EssayEntry,
  ReflectionNote,
  ReportItem,
  StudentProfile,
  TeacherQuestion,
  TeacherQuestionTopic,
  WorkId,
} from "../types";

const STORAGE_EPOCH_KEY = "nanip_storage_epoch_v1";
const STORAGE_EPOCH_VALUE = "2026-12-12-class4-sample";

const KEYS = {
  MESSAGES: "nanip_chat_messages_v2",
  REFLECTIONS: "nanip_reflections_v2",
  ESSAYS: "nanip_essays_v2",
  CUSTOM_TEXTS: "nanip_custom_texts_v1",
  REPORTS: "nanip_reports_v2",
  COMPARISONS: "nanip_comparisons_v2",
  STICKERS: "nanip_stickers_v2",
  TEACHER_QUESTIONS: "nanip_teacher_questions_v2",
} as const;

export function resetLegacyBrowserRecordsIfNeeded(): void {
  if (typeof window === "undefined") return;
  try {
    const currentEpoch = window.localStorage.getItem(STORAGE_EPOCH_KEY);
    if (currentEpoch === STORAGE_EPOCH_VALUE) return;

    const toDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("nanip_")) {
        toDelete.push(k);
      }
    }
    for (const k of toDelete) {
      window.localStorage.removeItem(k);
    }
    window.localStorage.setItem(STORAGE_EPOCH_KEY, STORAGE_EPOCH_VALUE);
  } catch {
    // Ignore storage access errors
  }
}

function scopedKey(base: string, studentId: string): string {
  return `${base}:${studentId}`;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback) && !Array.isArray(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function normalizeEssayList(raw: unknown): EssayEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is EssayEntry => {
        if (!item || typeof item !== "object") return false;
        const r = item as Record<string, unknown>;
        return (
          typeof r.id === "string" &&
          (r.workId === "dongbaek" || r.workId === "honggildong") &&
          typeof r.content === "string"
        );
      })
      .map((item) => ({
        id: item.id,
        workId: item.workId,
        title: typeof item.title === "string" ? item.title : "",
        content: item.content,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
      }));
  }

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const now = new Date().toISOString();
    const migrated: EssayEntry[] = [];
    for (const wid of ["dongbaek", "honggildong"] as const) {
      const val = obj[wid];
      if (typeof val === "string" && val.trim().length > 0) {
        migrated.push({
          id: `essay-${wid}-legacy`,
          workId: wid,
          title: "",
          content: val,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    return migrated;
  }

  return [];
}

export function loadMessages(studentId: string): ChatMessage[] {
  const raw = safeRead<ChatMessage[]>(scopedKey(KEYS.MESSAGES, studentId), []);
  return raw.filter(
    (item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.workId === "string" &&
      typeof item.characterId === "string" &&
      typeof item.text === "string"
  );
}

export function saveMessages(studentId: string, messages: ChatMessage[]): void {
  safeWrite(scopedKey(KEYS.MESSAGES, studentId), messages);
}

export function loadReflections(
  studentId: string
): Record<string, ReflectionNote> {
  const raw = safeRead<Record<string, ReflectionNote>>(
    scopedKey(KEYS.REFLECTIONS, studentId),
    {}
  );
  return raw && typeof raw === "object" ? raw : {};
}

export function saveReflections(
  studentId: string,
  notes: Record<string, ReflectionNote>
): void {
  safeWrite(scopedKey(KEYS.REFLECTIONS, studentId), notes);
}

export function loadEssays(studentId: string): EssayEntry[] {
  const raw = safeRead<unknown>(scopedKey(KEYS.ESSAYS, studentId), []);
  return normalizeEssayList(raw);
}

export function saveEssays(studentId: string, essays: EssayEntry[]): void {
  safeWrite(scopedKey(KEYS.ESSAYS, studentId), essays);
}

export function loadCustomTexts(): Partial<Record<WorkId, string>> {
  const raw = safeRead<Partial<Record<WorkId, string>>>(KEYS.CUSTOM_TEXTS, {});
  return raw && typeof raw === "object" ? raw : {};
}

export function saveCustomText(
  workId: WorkId,
  text: string
): Partial<Record<WorkId, string>> {
  const current = loadCustomTexts();
  const next: Partial<Record<WorkId, string>> = { ...current };
  if (text.trim().length === 0) {
    delete next[workId];
  } else {
    next[workId] = text;
  }
  safeWrite(KEYS.CUSTOM_TEXTS, next);
  return next;
}

export function getEffectiveWorkText(
  workId: WorkId,
  customTexts: Partial<Record<WorkId, string>>
): string {
  const custom = customTexts[workId];
  if (typeof custom === "string" && custom.trim().length > 0) {
    return custom;
  }
  return getDefaultWorkText(workId);
}

export function loadReports(studentId: string): ReportItem[] {
  const raw = safeRead<ReportItem[]>(scopedKey(KEYS.REPORTS, studentId), []);
  return raw.filter(
    (item) =>
      item && typeof item.id === "string" && typeof item.answerText === "string"
  );
}

export function saveReports(studentId: string, reports: ReportItem[]): void {
  safeWrite(scopedKey(KEYS.REPORTS, studentId), reports);
}

export function loadComparisons(studentId: string): ComparisonEntry[] {
  const raw = safeRead<ComparisonEntry[]>(
    scopedKey(KEYS.COMPARISONS, studentId),
    []
  );
  return raw.filter(
    (item) =>
      item &&
      typeof item.id === "string" &&
      Array.isArray(item.characterIds) &&
      Array.isArray(item.answers) &&
      typeof item.questionText === "string"
  );
}

export function saveComparisons(
  studentId: string,
  entries: ComparisonEntry[]
): void {
  safeWrite(scopedKey(KEYS.COMPARISONS, studentId), entries);
}

export function loadStickers(studentId: string): EmotionStickerNote[] {
  const raw = safeRead<EmotionStickerNote[]>(
    scopedKey(KEYS.STICKERS, studentId),
    []
  );
  return raw.filter(
    (item) =>
      item &&
      typeof item.id === "string" &&
      Array.isArray(item.stickers) &&
      typeof item.workId === "string" &&
      typeof item.characterId === "string"
  );
}

export function saveStickers(
  studentId: string,
  notes: EmotionStickerNote[]
): void {
  safeWrite(scopedKey(KEYS.STICKERS, studentId), notes);
}

export function countStudentQuestions(
  messages: ChatMessage[],
  workId: WorkId,
  characterId: CharacterId,
  comparisons: ComparisonEntry[] = []
): number {
  const chatCount = messages.filter(
    (m) =>
      m.workId === workId &&
      m.characterId === characterId &&
      m.role === "student"
  ).length;

  const compareCount = comparisons.filter(
    (c) => c.workId === workId && c.characterIds.includes(characterId)
  ).length;

  return chatCount + compareCount;
}

export function loadMyTeacherQuestions(studentId: string): TeacherQuestion[] {
  const raw = safeRead<TeacherQuestion[]>(
    scopedKey(KEYS.TEACHER_QUESTIONS, studentId),
    []
  );
  return raw.filter(
    (item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.questionText === "string"
  );
}

export function saveMyTeacherQuestions(
  studentId: string,
  list: TeacherQuestion[]
): void {
  safeWrite(scopedKey(KEYS.TEACHER_QUESTIONS, studentId), list);
}

// ===== 인증 API (토큰은 메모리에서만 유지) =====
export async function loginStudentAccount(payload: {
  grade: number;
  classNumber: number;
  name: string;
  password: string;
}): Promise<
  | {
      ok: true;
      token: string;
      student: StudentProfile;
      isNewAccount: boolean;
      record: ClassroomStudentRecord;
    }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch("/api/auth/student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token || !data.student) {
      return {
        ok: false,
        error:
          typeof data.error === "string"
            ? data.error
            : "입장하는 중 문제가 생겼어요. 다시 시도해 주세요.",
      };
    }
    return {
      ok: true,
      token: data.token,
      student: data.student as StudentProfile,
      isNewAccount: Boolean(data.isNewAccount),
      record: {
        ...(data.record as ClassroomStudentRecord),
        essays: normalizeEssayList(data.record?.essays),
      },
    };
  } catch {
    return { ok: false, error: "서버와 연결하지 못했어요." };
  }
}

export async function fetchTeacherAuthStatus(): Promise<{
  needsInitialSetup: boolean;
} | null> {
  try {
    const res = await fetch("/api/auth/teacher/status");
    if (!res.ok) return null;
    const data = await res.json();
    return { needsInitialSetup: Boolean(data.needsInitialSetup) };
  } catch {
    return null;
  }
}

export async function setupTeacherPasscode(
  passcode: string
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/auth/teacher/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      return {
        ok: false,
        error:
          typeof data.error === "string"
            ? data.error
            : "교사 비밀번호를 설정하지 못했어요.",
      };
    }
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: "서버와 연결하지 못했어요." };
  }
}

export async function loginTeacherPasscode(
  passcode: string
): Promise<
  | { ok: true; token: string }
  | { ok: false; error: string; needsInitialSetup?: boolean }
> {
  try {
    const res = await fetch("/api/auth/teacher/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      return {
        ok: false,
        error:
          typeof data.error === "string"
            ? data.error
            : "비밀번호가 맞지 않아요.",
        needsInitialSetup: Boolean(data.needsInitialSetup),
      };
    }
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: "서버와 연결하지 못했어요." };
  }
}

// ===== 교실 기록 & 질문 API =====
export async function syncClassroomJournal(
  token: string,
  payload: {
    messages: ChatMessage[];
    comparisons: ComparisonEntry[];
    stickers: EmotionStickerNote[];
    reflections: Record<string, ReflectionNote>;
    essays: EssayEntry[];
    reports: ReportItem[];
  }
): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch("/api/classroom/journal", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchMyTeacherQuestions(
  token: string
): Promise<TeacherQuestion[] | null> {
  if (!token) return null;
  try {
    const res = await fetch("/api/classroom/teacher-questions", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.questions) ? data.questions : null;
  } catch {
    return null;
  }
}

export async function submitTeacherQuestion(
  token: string,
  payload: {
    topic: TeacherQuestionTopic;
    questionText: string;
  }
): Promise<TeacherQuestion | null> {
  if (!token) return null;
  const res = await fetch("/api/classroom/teacher-questions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.question ?? null;
}

export async function fetchClassroomOverview(token: string): Promise<{
  students: ClassroomStudentRecord[];
  teacherQuestions: TeacherQuestion[];
} | null> {
  if (!token) return null;
  try {
    const res = await fetch("/api/classroom/overview", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const rawStudents = Array.isArray(data.students) ? data.students : [];
    const students: ClassroomStudentRecord[] = rawStudents.map(
      (s: ClassroomStudentRecord) => ({
        ...s,
        essays: normalizeEssayList(s.essays),
      })
    );
    return {
      students,
      teacherQuestions: Array.isArray(data.teacherQuestions)
        ? data.teacherQuestions
        : [],
    };
  } catch {
    return null;
  }
}

export async function replyTeacherQuestion(
  token: string,
  payload: {
    id: string;
    teacherReply: string;
    status: "pending" | "answered";
  }
): Promise<TeacherQuestion | null> {
  if (!token) return null;
  const res = await fetch(
    `/api/classroom/teacher-questions/${encodeURIComponent(payload.id)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        teacherReply: payload.teacherReply,
        status: payload.status,
      }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.question ?? null;
}
