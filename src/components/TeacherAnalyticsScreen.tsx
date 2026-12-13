import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Heart,
  MessageCircle,
  MessageSquareHeart,
  PenLine,
  RefreshCw,
  Search,
  Send,
  Users,
} from "lucide-react";
import { WORKS, getCharacterById } from "../data/characters";
import { findEvidenceInText } from "../data/texts";
import { HOME_THEME, getWorkTheme } from "../data/themes";
import type {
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
import { downloadJournalsCsv, downloadRecordsCsv } from "../utils/csvExport";
import {
  fetchClassroomOverview,
  replyTeacherQuestion,
} from "../utils/storage";
import { EMOTION_STICKER_MAP, EmotionStickerShape } from "./EmotionStickers";
import { EvidenceSheet, FullTextSheet } from "./WorkTextSheets";

interface TeacherAnalyticsScreenProps {
  authToken: string;
  studentProfile?: StudentProfile | null;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  stickers: EmotionStickerNote[];
  reflections: Record<string, ReflectionNote>;
  essays: EssayEntry[];
  reports: ReportItem[];
  getWorkText: (workId: WorkId) => string;
  onTeacherQuestionsUpdated?: () => void;
}

type TeacherDashboardTab = "roster" | "teacher_qna";
type RosterActivityFilter = "all" | "has_essay" | "has_chat" | "pending_qna";
type StudentDetailSection = "all" | "essays" | "chats" | "stickers" | "qna";

const TOPIC_LABELS: Record<TeacherQuestionTopic, string> = {
  general: "수업 전반",
  dongbaek: "「동백꽃」",
  honggildong: "「홍길동전」",
};

function formatDateTimeKo(iso?: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function compareStudents(
  a: ClassroomStudentRecord,
  b: ClassroomStudentRecord
): number {
  const ga = a.grade ?? 99;
  const gb = b.grade ?? 99;
  if (ga !== gb) return ga - gb;
  const ca = a.classNumber ?? 999;
  const cb = b.classNumber ?? 999;
  if (ca !== cb) return ca - cb;
  const na = a.name || a.studentLabel;
  const nb = b.name || b.studentLabel;
  return na.localeCompare(nb, "ko");
}

export const TeacherAnalyticsScreen: React.FC<TeacherAnalyticsScreenProps> = ({
  authToken,
  studentProfile,
  messages,
  comparisons,
  stickers,
  reflections,
  essays,
  reports,
  getWorkText,
  onTeacherQuestionsUpdated,
}) => {
  const [activeSubTab, setActiveSubTab] =
    useState<TeacherDashboardTab>("roster");

  // 서버에서 받아온 교실 전체 데이터
  const [serverStudents, setServerStudents] = useState<ClassroomStudentRecord[]>(
    []
  );
  const [teacherQuestions, setTeacherQuestions] = useState<TeacherQuestion[]>(
    []
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 1) 학생 명단 필터 & 선택된 학생 상세 (중학교 2학년 1~7반)
  const [rosterClassFilter, setRosterClassFilter] = useState<string>("all");
  const [rosterActivityFilter, setRosterActivityFilter] =
    useState<RosterActivityFilter>("all");
  const [rosterSearch, setRosterSearch] = useState<string>("");
  const [selectedRosterStudentId, setSelectedRosterStudentId] = useState<
    string | null
  >(null);
  const [detailSection, setDetailSection] =
    useState<StudentDetailSection>("all");
  const [detailWorkFilter, setDetailWorkFilter] = useState<"all" | WorkId>(
    "all"
  );

  // 근거 원문 확인 모달
  const [checkingEvidence, setCheckingEvidence] = useState<{
    workId: WorkId;
    quote: string;
  } | null>(null);
  const [fullTextModal, setFullTextModal] = useState<{
    workId: WorkId;
    query: string;
  } | null>(null);

  // 2) 선생님 질문함 상태 (목록 및 학생 상세 공용)
  const [qnaStatusFilter, setQnaStatusFilter] = useState<
    "all" | "pending" | "answered"
  >("all");
  const [qnaTopicFilter, setQnaTopicFilter] = useState<
    "all" | TeacherQuestionTopic
  >("all");
  const [qnaSearch, setQnaSearch] = useState<string>("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!authToken) return;
    setIsRefreshing(true);
    try {
      const data = await fetchClassroomOverview(authToken);
      if (data) {
        setServerStudents(data.students);
        setTeacherQuestions(data.teacherQuestions);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadOverview();
    const timer = window.setInterval(() => {
      loadOverview();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadOverview]);

  // 서버에 올라온 학생 명단/기록 + 현재 로그인한 학생(있다면)의 최신 로컬 기록 병합
  const allStudents = useMemo<ClassroomStudentRecord[]>(() => {
    const map = new Map<string, ClassroomStudentRecord>();
    for (const stu of serverStudents) {
      map.set(stu.clientId, stu);
    }

    if (studentProfile) {
      const sid = studentProfile.studentId;
      const existing = map.get(sid);
      const hasLocalContent =
        messages.length > 0 ||
        comparisons.length > 0 ||
        stickers.length > 0 ||
        essays.some((e) => e.content.trim().length > 0) ||
        reports.length > 0;

      if (!existing || hasLocalContent) {
        map.set(sid, {
          clientId: sid,
          grade: studentProfile.grade,
          classNumber: studentProfile.classNumber,
          name: studentProfile.name,
          studentLabel: studentProfile.studentLabel,
          updatedAt: existing?.updatedAt ?? new Date().toISOString(),
          lastLoginAt: existing?.lastLoginAt,
          messages: hasLocalContent ? messages : existing?.messages ?? [],
          comparisons: hasLocalContent
            ? comparisons
            : existing?.comparisons ?? [],
          stickers: hasLocalContent ? stickers : existing?.stickers ?? [],
          reflections: hasLocalContent
            ? reflections
            : existing?.reflections ?? {},
          essays: hasLocalContent ? essays : existing?.essays ?? [],
          reports: hasLocalContent ? reports : existing?.reports ?? [],
        });
      }
    }

    return Array.from(map.values()).sort(compareStudents);
  }, [
    serverStudents,
    studentProfile,
    messages,
    comparisons,
    stickers,
    reflections,
    essays,
    reports,
  ]);

  const rosterClassOptions = [1, 2, 3, 4, 5, 6, 7];

  const filteredRosterStudents = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (
        rosterClassFilter !== "all" &&
        String(s.classNumber ?? "") !== rosterClassFilter
      ) {
        return false;
      }
      if (q && !s.studentLabel.toLowerCase().includes(q)) {
        return false;
      }
      if (rosterActivityFilter === "has_essay") {
        const count = (s.essays ?? []).filter((e) => e.content.trim()).length;
        if (count === 0) return false;
      } else if (rosterActivityFilter === "has_chat") {
        const chatCount =
          s.messages.filter((m) => m.role === "student").length +
          s.comparisons.length;
        if (chatCount === 0) return false;
      } else if (rosterActivityFilter === "pending_qna") {
        const hasPending = teacherQuestions.some(
          (tq) => tq.clientId === s.clientId && tq.status === "pending"
        );
        if (!hasPending) return false;
      }
      return true;
    });
  }, [
    allStudents,
    rosterClassFilter,
    rosterActivityFilter,
    rosterSearch,
    teacherQuestions,
  ]);

  const rosterStats = useMemo(() => {
    let totalEssays = 0;
    let totalChats = 0;
    for (const s of filteredRosterStudents) {
      totalEssays += (s.essays ?? []).filter((e) => e.content.trim()).length;
      totalChats +=
        s.messages.filter((m) => m.role === "student").length +
        s.comparisons.length;
    }
    const pendingInRoster = teacherQuestions.filter(
      (q) =>
        q.status === "pending" &&
        filteredRosterStudents.some((s) => s.clientId === q.clientId)
    ).length;

    return {
      studentCount: filteredRosterStudents.length,
      totalEssays,
      totalChats,
      pendingInRoster,
    };
  }, [filteredRosterStudents, teacherQuestions]);

  const selectedRosterStudent = useMemo(
    () =>
      selectedRosterStudentId
        ? allStudents.find((s) => s.clientId === selectedRosterStudentId) ?? null
        : null,
    [allStudents, selectedRosterStudentId]
  );

  const selectedStudentIdx = useMemo(() => {
    if (!selectedRosterStudent) return -1;
    return filteredRosterStudents.findIndex(
      (s) => s.clientId === selectedRosterStudent.clientId
    );
  }, [filteredRosterStudents, selectedRosterStudent]);

  // CSV 내보내기용 전체 대화/신고
  const aggregatedMessages = useMemo(
    () => filteredRosterStudents.flatMap((s) => s.messages),
    [filteredRosterStudents]
  );
  const aggregatedComparisons = useMemo(
    () => filteredRosterStudents.flatMap((s) => s.comparisons),
    [filteredRosterStudents]
  );
  const aggregatedReports = useMemo(() => {
    const seen = new Set<string>();
    const combined: ReportItem[] = [];
    for (const stu of filteredRosterStudents) {
      for (const rep of stu.reports) {
        if (!seen.has(rep.id)) {
          seen.add(rep.id);
          combined.push(rep);
        }
      }
    }
    return combined;
  }, [filteredRosterStudents]);

  // 선생님 질문함 필터링 & 답변
  const pendingQnaCount = teacherQuestions.filter(
    (q) => q.status === "pending"
  ).length;
  const answeredQnaCount = teacherQuestions.filter(
    (q) => q.status === "answered"
  ).length;

  const filteredTeacherQuestions = useMemo(() => {
    const qLower = qnaSearch.trim().toLowerCase();
    return teacherQuestions.filter((q) => {
      if (qnaStatusFilter !== "all" && q.status !== qnaStatusFilter) {
        return false;
      }
      if (qnaTopicFilter !== "all" && q.topic !== qnaTopicFilter) {
        return false;
      }
      if (
        qLower &&
        !q.studentLabel.toLowerCase().includes(qLower) &&
        !q.questionText.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [teacherQuestions, qnaStatusFilter, qnaTopicFilter, qnaSearch]);

  const handleSaveTeacherReply = async (
    q: TeacherQuestion,
    markOnly = false
  ) => {
    const draft = (replyDrafts[q.id] ?? q.teacherReply ?? "").trim();
    if (!markOnly && !draft && !q.teacherReply) {
      return;
    }
    setSavingReplyId(q.id);
    try {
      const updated = await replyTeacherQuestion(authToken, {
        id: q.id,
        teacherReply: markOnly ? q.teacherReply : draft,
        status: "answered",
      });
      if (updated) {
        setTeacherQuestions((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        onTeacherQuestionsUpdated?.();
      }
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleOpenEvidence = (workId: WorkId, quote?: string) => {
    const clean = (quote ?? "").trim();
    if (clean && findEvidenceInText(getWorkText(workId), clean)) {
      setCheckingEvidence({ workId, quote: clean });
      return;
    }
    setFullTextModal({ workId, query: clean });
  };

  const handleSelectStudent = (studentId: string) => {
    setSelectedRosterStudentId(studentId);
    setDetailSection("all");
    setDetailWorkFilter("all");
  };

  return (
    <div
      className="flex-1 flex flex-col"
      style={{ backgroundColor: HOME_THEME.bg, color: HOME_THEME.text }}
    >
      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-10 flex flex-col gap-5">
        {/* 상단 제목 + 새로고침 + 2개 핵심 탭 */}
        <header className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1
                className="font-display font-bold text-[28px] leading-tight"
                style={{ color: HOME_THEME.text }}
              >
                교사 모아보기
              </h1>
              <p
                className="text-xs mt-0.5"
                style={{ color: HOME_THEME.subtext }}
              >
                학생 명단에서 감상문과 인물 대화 기록을 확인하고, 학생 질문에
                답변할 수 있어요
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={loadOverview}
                disabled={isRefreshing}
                aria-label="교실 기록 새로고침"
                className="min-h-[40px] rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold border inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60 shadow-[0_6px_16px_-10px_rgba(59,42,51,0.16)] transition-all active:scale-[0.98]"
                style={{
                  borderColor: HOME_THEME.border,
                  color: HOME_THEME.text,
                }}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>새로고침</span>
              </button>
            </div>
          </div>

          {/* 깔끔한 2개 핵심 탭 (학생 명단 / 선생님 질문) */}
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-white/95 border shadow-[0_6px_18px_-12px_rgba(59,42,51,0.16)] max-w-md"
            style={{ borderColor: HOME_THEME.border }}
            role="tablist"
            aria-label="교사 보기 영역"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === "roster"}
              onClick={() => setActiveSubTab("roster")}
              className="min-h-[40px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
              style={
                activeSubTab === "roster"
                  ? {
                      backgroundColor: HOME_THEME.accent,
                      color: "#FFFFFF",
                    }
                  : {
                      color: HOME_THEME.subtext,
                    }
              }
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>학생 명단 ({allStudents.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === "teacher_qna"}
              onClick={() => setActiveSubTab("teacher_qna")}
              className="min-h-[40px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
              style={
                activeSubTab === "teacher_qna"
                  ? {
                      backgroundColor: HOME_THEME.accent,
                      color: "#FFFFFF",
                    }
                  : {
                      color: HOME_THEME.subtext,
                    }
              }
            >
              <MessageSquareHeart
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                선생님 질문
                {pendingQnaCount > 0 ? ` (${pendingQnaCount})` : ""}
              </span>
            </button>
          </div>
        </header>

        {/* ==================== 1) 학생 명단 (목록 ↔ 개별 학생 포트폴리오) ==================== */}
        {activeSubTab === "roster" ? (
          selectedRosterStudent ? (
            <div className="space-y-4">
              {/* 상단 내비게이션: 명단 돌아가기 + 이전/다음 학생 */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRosterStudentId(null)}
                  className="min-h-[38px] rounded-full bg-white px-3.5 py-1.5 border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-black/[0.02]"
                  style={{
                    borderColor: HOME_THEME.border,
                    color: HOME_THEME.text,
                  }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>학생 명단으로</span>
                </button>

                {filteredRosterStudents.length > 1 && selectedStudentIdx >= 0 ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={selectedStudentIdx <= 0}
                      onClick={() =>
                        handleSelectStudent(
                          filteredRosterStudents[selectedStudentIdx - 1].clientId
                        )
                      }
                      className="min-h-[34px] rounded-full bg-white px-3 py-1 border inline-flex items-center gap-1 text-xs font-semibold cursor-pointer disabled:opacity-40"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>이전 학생</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        selectedStudentIdx >= filteredRosterStudents.length - 1
                      }
                      onClick={() =>
                        handleSelectStudent(
                          filteredRosterStudents[selectedStudentIdx + 1].clientId
                        )
                      }
                      className="min-h-[34px] rounded-full bg-white px-3 py-1 border inline-flex items-center gap-1 text-xs font-semibold cursor-pointer disabled:opacity-40"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      <span>다음 학생</span>
                      <ChevronRight
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ) : null}
              </div>

              {(() => {
                const stu = selectedRosterStudent;
                const allStuEssays = [...(stu.essays ?? [])]
                  .filter((e) => e.content.trim().length > 0)
                  .sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime()
                  );
                const visibleEssays = allStuEssays.filter(
                  (e) =>
                    detailWorkFilter === "all" || e.workId === detailWorkFilter
                );

                const allStuTurns = stu.messages
                  .map((m, idx) => ({ m, idx }))
                  .filter(({ m }) => m.role === "student")
                  .map(({ m, idx }) => ({
                    question: m,
                    reply:
                      stu.messages[idx + 1]?.role === "character"
                        ? stu.messages[idx + 1]
                        : undefined,
                  }));
                const visibleTurns = allStuTurns.filter(
                  ({ question }) =>
                    detailWorkFilter === "all" ||
                    question.workId === detailWorkFilter
                );

                const visibleComparisons = stu.comparisons.filter(
                  (c) =>
                    detailWorkFilter === "all" || c.workId === detailWorkFilter
                );

                const visibleStickers = stu.stickers.filter(
                  (s) =>
                    detailWorkFilter === "all" || s.workId === detailWorkFilter
                );

                const stuQuestions = teacherQuestions.filter(
                  (q) => q.clientId === stu.clientId
                );
                const stuPendingCount = stuQuestions.filter(
                  (q) => q.status === "pending"
                ).length;

                const totalChatCount =
                  allStuTurns.length + stu.comparisons.length;

                return (
                  <div className="space-y-4">
                    {/* 학생 프로필 & 핵심 통계 카드 */}
                    <section
                      className="rounded-[26px] bg-white/95 p-5 sm:p-6 border shadow-[0_10px_28px_-16px_rgba(59,42,51,0.16)] space-y-4"
                      style={{ borderColor: HOME_THEME.border }}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <h2
                            className="font-display font-bold text-2xl sm:text-[26px]"
                            style={{ color: HOME_THEME.text }}
                          >
                            {stu.studentLabel}
                          </h2>
                          <p
                            className="text-xs mt-0.5 tabular-nums"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            최근 활동: {formatDateTimeKo(stu.updatedAt)}
                          </p>
                        </div>

                        <div className="flex gap-1.5">
                          {(
                            [
                              { id: "all", label: "전체 작품" },
                              { id: "dongbaek", label: "「동백꽃」" },
                              { id: "honggildong", label: "「홍길동전」" },
                            ] as const
                          ).map((wOpt) => {
                            const selected = detailWorkFilter === wOpt.id;
                            return (
                              <button
                                key={wOpt.id}
                                type="button"
                                onClick={() => setDetailWorkFilter(wOpt.id)}
                                className="min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                                style={
                                  selected
                                    ? {
                                        backgroundColor: HOME_THEME.accent,
                                        borderColor: HOME_THEME.accent,
                                        color: "#FFFFFF",
                                      }
                                    : {
                                        backgroundColor: HOME_THEME.bg,
                                        borderColor: HOME_THEME.border,
                                        color: HOME_THEME.text,
                                      }
                                }
                              >
                                {wOpt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 영역 전환 요약 버튼 (클릭 시 해당 영역만 집중해서 보기) */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(
                          [
                            { id: "all", label: "전체 보기", count: null },
                            {
                              id: "essays",
                              label: "감상문",
                              count: `${allStuEssays.length}편`,
                            },
                            {
                              id: "chats",
                              label: "대화 기록",
                              count: `${totalChatCount}회`,
                            },
                            {
                              id: "stickers",
                              label: "마음 스티커",
                              count: `${stu.stickers.length}건`,
                            },
                            {
                              id: "qna",
                              label: "선생님 질문",
                              count:
                                stuPendingCount > 0
                                  ? `대기 ${stuPendingCount}`
                                  : `${stuQuestions.length}건`,
                            },
                          ] as const
                        ).map((sec) => {
                          const active = detailSection === sec.id;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setDetailSection(sec.id)}
                              className="rounded-2xl p-2.5 border text-left transition-colors cursor-pointer"
                              style={
                                active
                                  ? {
                                      backgroundColor: HOME_THEME.light,
                                      borderColor: HOME_THEME.accent,
                                      color: HOME_THEME.text,
                                    }
                                  : {
                                      backgroundColor: HOME_THEME.bg,
                                      borderColor: HOME_THEME.border,
                                      color: HOME_THEME.subtext,
                                    }
                              }
                            >
                              <p className="text-[11px] font-semibold">
                                {sec.label}
                              </p>
                              <p
                                className="font-display font-bold text-base mt-0.5 tabular-nums"
                                style={{
                                  color: active
                                    ? HOME_THEME.accent
                                    : HOME_THEME.text,
                                }}
                              >
                                {sec.count ?? "모두 펼침"}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* A. 선생님께 보낸 질문 (학생 상세 화면에서도 바로 답변 가능) */}
                    {detailSection === "all" || detailSection === "qna" ? (
                      <section
                        aria-label="선생님께 보낸 질문"
                        className="rounded-[24px] bg-white/95 p-5 border space-y-3"
                        style={{ borderColor: HOME_THEME.border }}
                      >
                        <h3
                          className="text-sm font-bold flex items-center gap-1.5"
                          style={{ color: HOME_THEME.accent }}
                        >
                          <MessageSquareHeart
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                          <span>선생님께 보낸 질문 ({stuQuestions.length})</span>
                        </h3>

                        {stuQuestions.length === 0 ? (
                          <p
                            className="text-xs"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            선생님께 보낸 질문이 아직 없어요.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {stuQuestions.map((q) => {
                              const draftVal =
                                replyDrafts[q.id] ?? q.teacherReply ?? "";
                              const isAnswered = q.status === "answered";
                              const isSaving = savingReplyId === q.id;
                              const inputId = `detail-reply-${q.id}`;

                              return (
                                <div
                                  key={q.id}
                                  className="rounded-2xl p-4 border space-y-2.5"
                                  style={{
                                    backgroundColor: HOME_THEME.bg,
                                    borderColor: HOME_THEME.border,
                                  }}
                                >
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span
                                      className="font-bold"
                                      style={{ color: HOME_THEME.accent }}
                                    >
                                      {TOPIC_LABELS[q.topic] ?? "수업 전반"} ·{" "}
                                      {formatDateTimeKo(q.createdAt)}
                                    </span>
                                    <span
                                      className="inline-flex items-center gap-1 font-bold"
                                      style={{
                                        color: isAnswered
                                          ? "#1E7B52"
                                          : HOME_THEME.accent,
                                      }}
                                    >
                                      {isAnswered ? (
                                        <CheckCircle2
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <Clock
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>
                                        {isAnswered ? "답변 완료" : "답변 대기"}
                                      </span>
                                    </span>
                                  </div>

                                  <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                                    {q.questionText}
                                  </p>

                                  <div className="space-y-2">
                                    <label htmlFor={inputId} className="sr-only">
                                      선생님 답변 입력
                                    </label>
                                    <textarea
                                      id={inputId}
                                      rows={2}
                                      value={draftVal}
                                      onChange={(e) =>
                                        setReplyDrafts((prev) => ({
                                          ...prev,
                                          [q.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="학생에게 보낼 답변을 적어 주세요"
                                      className="w-full rounded-xl bg-white p-2.5 text-xs leading-relaxed border outline-none resize-y"
                                      style={{
                                        borderColor: HOME_THEME.border,
                                        color: HOME_THEME.text,
                                      }}
                                    />
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={
                                          isSaving ||
                                          draftVal.trim().length === 0
                                        }
                                        onClick={() =>
                                          handleSaveTeacherReply(q, false)
                                        }
                                        className="min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                                        style={{
                                          backgroundColor: HOME_THEME.accent,
                                        }}
                                      >
                                        <Send
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                        <span>
                                          {isSaving
                                            ? "저장 중..."
                                            : q.teacherReply
                                            ? "답변 수정"
                                            : "답변 보내기"}
                                        </span>
                                      </button>
                                      {!isAnswered ? (
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() =>
                                            handleSaveTeacherReply(q, true)
                                          }
                                          className="min-h-[36px] rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold border cursor-pointer"
                                          style={{
                                            borderColor: HOME_THEME.border,
                                            color: HOME_THEME.text,
                                          }}
                                        >
                                          확인 표시
                                        </button>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    ) : null}

                    {/* B. 작성한 감상문 (날짜별) */}
                    {detailSection === "all" || detailSection === "essays" ? (
                      <section
                        aria-label="작성한 감상문"
                        className="rounded-[24px] bg-white/95 p-5 border space-y-3"
                        style={{ borderColor: HOME_THEME.border }}
                      >
                        <h3
                          className="text-sm font-bold flex items-center gap-1.5"
                          style={{ color: HOME_THEME.accent }}
                        >
                          <PenLine className="w-4 h-4" aria-hidden="true" />
                          <span>작성한 감상문 ({visibleEssays.length}편)</span>
                        </h3>

                        {visibleEssays.length === 0 ? (
                          <p
                            className="text-xs"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            작성한 감상문이 아직 없어요.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {visibleEssays.map((es, idx) => {
                              const wTheme = getWorkTheme(es.workId);
                              return (
                                <article
                                  key={es.id}
                                  className="rounded-2xl p-4 border space-y-2"
                                  style={{
                                    backgroundColor: wTheme.bg,
                                    borderColor: wTheme.border,
                                  }}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span
                                      className="font-bold"
                                      style={{ color: wTheme.accent }}
                                    >
                                      「{WORKS[es.workId].title}」 ·{" "}
                                      {es.title.trim() ||
                                        `${visibleEssays.length - idx}번째 감상문`}
                                    </span>
                                    <span
                                      className="inline-flex items-center gap-1 text-[11px] tabular-nums"
                                      style={{ color: wTheme.subtext }}
                                    >
                                      <Calendar
                                        className="w-3 h-3"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        {formatDateTimeKo(es.createdAt)} ·{" "}
                                        {es.content.trim().length}자
                                      </span>
                                    </span>
                                  </div>
                                  <p className="text-xs sm:text-[14px] leading-7 whitespace-pre-wrap">
                                    {es.content}
                                  </p>
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    ) : null}

                    {/* C. 인물과의 대화 기록 (1:1 대화 + 같이 물어보기) */}
                    {detailSection === "all" || detailSection === "chats" ? (
                      <section
                        aria-label="인물과의 대화 기록"
                        className="rounded-[24px] bg-white/95 p-5 border space-y-3"
                        style={{ borderColor: HOME_THEME.border }}
                      >
                        <h3
                          className="text-sm font-bold flex items-center gap-1.5"
                          style={{ color: HOME_THEME.accent }}
                        >
                          <MessageCircle
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                          <span>
                            인물과의 대화 기록 (
                            {visibleTurns.length + visibleComparisons.length}회)
                          </span>
                        </h3>

                        {visibleTurns.length === 0 &&
                        visibleComparisons.length === 0 ? (
                          <p
                            className="text-xs"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            인물과 나눈 대화 기록이 아직 없어요.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {visibleTurns.map(({ question, reply }) => {
                              const wTheme = getWorkTheme(question.workId);
                              const charName =
                                getCharacterById(question.characterId)?.name ??
                                question.characterId;
                              return (
                                <div
                                  key={question.id}
                                  className="rounded-2xl p-4 border text-xs space-y-2"
                                  style={{
                                    backgroundColor: wTheme.bg,
                                    borderColor: wTheme.border,
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span
                                      className="font-bold"
                                      style={{ color: wTheme.accent }}
                                    >
                                      「{WORKS[question.workId].title}」 ·{" "}
                                      {charName}
                                    </span>
                                    <span
                                      className="tabular-nums shrink-0"
                                      style={{ color: wTheme.subtext }}
                                    >
                                      {formatDateTimeKo(question.createdAt)}
                                    </span>
                                  </div>

                                  <div
                                    className="rounded-xl bg-white px-3.5 py-2.5 border"
                                    style={{ borderColor: wTheme.border }}
                                  >
                                    <span
                                      className="font-bold mr-1.5"
                                      style={{ color: wTheme.text }}
                                    >
                                      학생:
                                    </span>
                                    <span>{question.text}</span>
                                  </div>

                                  {reply ? (
                                    <div
                                      className="rounded-xl px-3.5 py-2.5 border leading-relaxed space-y-1.5"
                                      style={{
                                        backgroundColor: wTheme.light,
                                        borderColor: wTheme.border,
                                      }}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                          className="font-bold"
                                          style={{ color: wTheme.accent }}
                                        >
                                          {charName} 답변
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          {reply.status === "not_in_text" ? (
                                            <span
                                              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold border"
                                              style={{
                                                borderColor: wTheme.accent,
                                                color: wTheme.accent,
                                              }}
                                            >
                                              작품에 없는 내용
                                            </span>
                                          ) : null}
                                          {reply.reported ? (
                                            <span
                                              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold border"
                                              style={{
                                                borderColor: HOME_THEME.accent,
                                                color: HOME_THEME.accent,
                                              }}
                                            >
                                              신고됨
                                            </span>
                                          ) : null}
                                          {reply.evidenceQuote ? (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleOpenEvidence(
                                                  question.workId,
                                                  reply.evidenceQuote
                                                )
                                              }
                                              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer"
                                              style={{
                                                borderColor: wTheme.border,
                                                color: wTheme.text,
                                              }}
                                            >
                                              <BookOpen
                                                className="w-3 h-3"
                                                aria-hidden="true"
                                              />
                                              <span>근거 확인</span>
                                            </button>
                                          ) : null}
                                        </div>
                                      </div>
                                      <p className="text-xs sm:text-[13px]">
                                        {reply.text}
                                      </p>
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}

                            {visibleComparisons.map((comp) => {
                              const wTheme = getWorkTheme(comp.workId);
                              const names = comp.characterIds
                                .map((id) => getCharacterById(id)?.name ?? id)
                                .join(" · ");
                              return (
                                <div
                                  key={comp.id}
                                  className="rounded-2xl p-4 border text-xs space-y-2"
                                  style={{
                                    backgroundColor: wTheme.bg,
                                    borderColor: wTheme.border,
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span
                                      className="font-bold"
                                      style={{ color: wTheme.accent }}
                                    >
                                      「{WORKS[comp.workId].title}」 · 같이
                                      물어보기 ({names})
                                    </span>
                                    <span
                                      className="tabular-nums shrink-0"
                                      style={{ color: wTheme.subtext }}
                                    >
                                      {formatDateTimeKo(comp.createdAt)}
                                    </span>
                                  </div>
                                  <div
                                    className="rounded-xl bg-white px-3.5 py-2.5 border"
                                    style={{ borderColor: wTheme.border }}
                                  >
                                    <span className="font-bold mr-1.5">
                                      학생:
                                    </span>
                                    <span>{comp.questionText}</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    {comp.answers.map((ans) => (
                                      <div
                                        key={ans.characterId}
                                        className="rounded-xl px-3.5 py-2.5 border leading-relaxed"
                                        style={{
                                          backgroundColor: wTheme.light,
                                          borderColor: wTheme.border,
                                        }}
                                      >
                                        <span
                                          className="font-bold mr-1.5"
                                          style={{ color: wTheme.accent }}
                                        >
                                          {getCharacterById(ans.characterId)
                                            ?.name ?? ans.characterId}
                                          :
                                        </span>
                                        <span>{ans.answer}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    ) : null}

                    {/* D. 마음 스티커 */}
                    {detailSection === "all" || detailSection === "stickers" ? (
                      <section
                        aria-label="마음 스티커 기록"
                        className="rounded-[24px] bg-white/95 p-5 border space-y-3"
                        style={{ borderColor: HOME_THEME.border }}
                      >
                        <h3
                          className="text-sm font-bold flex items-center gap-1.5"
                          style={{ color: HOME_THEME.accent }}
                        >
                          <Heart className="w-4 h-4" aria-hidden="true" />
                          <span>마음 스티커 ({visibleStickers.length}건)</span>
                        </h3>

                        {visibleStickers.length === 0 ? (
                          <p
                            className="text-xs"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            남긴 마음 스티커가 아직 없어요.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {visibleStickers.map((st) => {
                              const wTheme = getWorkTheme(st.workId);
                              const charName =
                                getCharacterById(st.characterId)?.name ??
                                st.characterId;
                              return (
                                <div
                                  key={st.id}
                                  className="rounded-2xl p-3.5 border text-xs space-y-2"
                                  style={{
                                    backgroundColor: HOME_THEME.bg,
                                    borderColor: HOME_THEME.border,
                                  }}
                                >
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span
                                      className="font-bold"
                                      style={{ color: wTheme.accent }}
                                    >
                                      「{WORKS[st.workId].title}」 · {charName}
                                    </span>
                                    <span
                                      style={{ color: HOME_THEME.subtext }}
                                    >
                                      {formatDateTimeKo(st.createdAt)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {st.stickers.map((sid) => {
                                      const def = EMOTION_STICKER_MAP[sid];
                                      if (!def) return null;
                                      return (
                                        <span
                                          key={sid}
                                          className="rounded-xl px-2 py-1 border inline-flex items-center gap-1 text-[11px] font-bold"
                                          style={{
                                            backgroundColor: def.bg,
                                            borderColor: wTheme.border,
                                          }}
                                        >
                                          <EmotionStickerShape
                                            id={sid}
                                            className="w-4 h-4"
                                          />
                                          <span>{def.label}</span>
                                        </span>
                                      );
                                    })}
                                  </div>
                                  {st.evidenceText ? (
                                    <p className="leading-relaxed">
                                      <strong
                                        style={{ color: HOME_THEME.subtext }}
                                      >
                                        근거:
                                      </strong>{" "}
                                      {st.evidenceText}
                                    </p>
                                  ) : null}
                                  {st.reasonText ? (
                                    <p className="leading-relaxed">
                                      <strong
                                        style={{ color: HOME_THEME.subtext }}
                                      >
                                        이유:
                                      </strong>{" "}
                                      {st.reasonText}
                                    </p>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    ) : null}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-4">
              {/* 반별 · 활동 여부 · 이름 검색 + CSV 다운로드 */}
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-2">
                    <div
                      className="w-full min-h-[42px] rounded-xl bg-white/90 px-3 text-xs font-bold border flex items-center justify-center"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      중학교 2학년
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <label htmlFor="roster-class-filter" className="sr-only">
                      반 선택
                    </label>
                    <select
                      id="roster-class-filter"
                      value={rosterClassFilter}
                      onChange={(e) => setRosterClassFilter(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl bg-white px-3 text-xs font-semibold border outline-none"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      <option value="all">전체 반 (1~7반)</option>
                      {rosterClassOptions.map((c) => (
                        <option key={c} value={String(c)}>
                          {c}반
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="roster-activity-filter"
                      className="sr-only"
                    >
                      활동 필터
                    </label>
                    <select
                      id="roster-activity-filter"
                      value={rosterActivityFilter}
                      onChange={(e) =>
                        setRosterActivityFilter(
                          e.target.value as RosterActivityFilter
                        )
                      }
                      className="w-full min-h-[42px] rounded-xl bg-white px-3 text-xs font-semibold border outline-none"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      <option value="all">모든 학생</option>
                      <option value="has_essay">감상문 작성 학생</option>
                      <option value="has_chat">대화 참여 학생</option>
                      <option value="pending_qna">질문 답변 대기</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4 relative">
                    <label htmlFor="roster-name-search" className="sr-only">
                      학생 이름 검색
                    </label>
                    <Search
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: HOME_THEME.subtext }}
                      aria-hidden="true"
                    />
                    <input
                      id="roster-name-search"
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => setRosterSearch(e.target.value)}
                      placeholder="학생 이름 또는 반 검색"
                      className="w-full min-h-[42px] rounded-xl bg-white pl-9 pr-3.5 text-xs border outline-none"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    />
                  </div>
                </div>

                {/* CSV 내보내기 줄 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="text-xs font-medium"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    학생을 선택하면 감상문, 인물 대화, 마음 스티커, 질문을 한 번에
                    확인할 수 있어요.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadJournalsCsv(filteredRosterStudents)}
                      disabled={filteredRosterStudents.length === 0}
                      className="min-h-[36px] rounded-full bg-white px-3.5 py-1 text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      style={{
                        borderColor: HOME_THEME.accent,
                        color: HOME_THEME.accent,
                      }}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>감상 CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadRecordsCsv(
                          aggregatedMessages,
                          aggregatedComparisons,
                          aggregatedReports
                        )
                      }
                      disabled={filteredRosterStudents.length === 0}
                      className="min-h-[36px] rounded-full bg-white px-3.5 py-1 text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      style={{
                        borderColor: HOME_THEME.border,
                        color: HOME_THEME.text,
                      }}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>대화 CSV</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 명단 요약 4종 카드 */}
              <section
                aria-label="학생 명단 요약"
                className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
              >
                <div
                  className="rounded-2xl bg-white/95 p-3.5 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    조회된 학생
                  </p>
                  <p className="font-display font-bold text-2xl mt-1 tabular-nums">
                    {rosterStats.studentCount}명
                  </p>
                </div>
                <div
                  className="rounded-2xl bg-white/95 p-3.5 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    작성된 감상문
                  </p>
                  <p
                    className="font-display font-bold text-2xl mt-1 tabular-nums"
                    style={{ color: HOME_THEME.accent }}
                  >
                    {rosterStats.totalEssays}편
                  </p>
                </div>
                <div
                  className="rounded-2xl bg-white/95 p-3.5 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    인물 대화
                  </p>
                  <p className="font-display font-bold text-2xl mt-1 tabular-nums">
                    {rosterStats.totalChats}회
                  </p>
                </div>
                <div
                  className="rounded-2xl bg-white/95 p-3.5 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    답변 대기 질문
                  </p>
                  <p
                    className="font-display font-bold text-2xl mt-1 tabular-nums"
                    style={{
                      color:
                        rosterStats.pendingInRoster > 0
                          ? HOME_THEME.accent
                          : HOME_THEME.text,
                    }}
                  >
                    {rosterStats.pendingInRoster}건
                  </p>
                </div>
              </section>

              {/* 깔끔한 학생 명단 표/카드 */}
              {filteredRosterStudents.length === 0 ? (
                <div
                  className="rounded-[24px] bg-white p-8 border text-center space-y-2"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  <Users
                    className="w-7 h-7 mx-auto"
                    style={{ color: HOME_THEME.accent }}
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold">
                    {allStudents.length === 0
                      ? "아직 로그인한 학생이 없어요."
                      : "검색 조건에 맞는 학생이 없어요."}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: HOME_THEME.subtext }}
                  >
                    학생들이 2학년 반·이름·비밀번호로 입장하면 이 명단에
                    자동으로 정리됩니다.
                  </p>
                </div>
              ) : (
                <div
                  className="rounded-[24px] bg-white/95 border overflow-hidden shadow-[0_8px_22px_-12px_rgba(59,42,51,0.15)]"
                  style={{ borderColor: HOME_THEME.border }}
                >
                  {/* 데스크톱 테이블 */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr
                          className="border-b text-[11px] font-bold"
                          style={{
                            backgroundColor: HOME_THEME.bg,
                            borderColor: HOME_THEME.border,
                            color: HOME_THEME.subtext,
                          }}
                        >
                          <th className="py-3.5 px-4">반</th>
                          <th className="py-3.5 px-4">이름</th>
                          <th className="py-3.5 px-4">감상문</th>
                          <th className="py-3.5 px-4">대화 · 스티커</th>
                          <th className="py-3.5 px-4">선생님 질문</th>
                          <th className="py-3.5 px-4">최근 활동</th>
                          <th className="py-3.5 px-4 text-right">상세</th>
                        </tr>
                      </thead>
                      <tbody
                        className="divide-y text-xs"
                        style={{ borderColor: HOME_THEME.border }}
                      >
                        {filteredRosterStudents.map((stu) => {
                          const essayList = (stu.essays ?? []).filter((e) =>
                            e.content.trim()
                          );
                          const dongbaekCount = essayList.filter(
                            (e) => e.workId === "dongbaek"
                          ).length;
                          const hongCount = essayList.filter(
                            (e) => e.workId === "honggildong"
                          ).length;
                          const chatCount =
                            stu.messages.filter((m) => m.role === "student")
                              .length + stu.comparisons.length;
                          const qnaAll = teacherQuestions.filter(
                            (q) => q.clientId === stu.clientId
                          );
                          const qnaPending = qnaAll.filter(
                            (q) => q.status === "pending"
                          ).length;
                          const classText =
                            stu.grade && stu.classNumber
                              ? `${stu.grade}학년 ${stu.classNumber}반`
                              : "-";
                          const nameText = stu.name || stu.studentLabel;

                          return (
                            <tr
                              key={stu.clientId}
                              onClick={() => handleSelectStudent(stu.clientId)}
                              className="hover:bg-black/[0.02] transition-colors cursor-pointer"
                              style={{ borderColor: HOME_THEME.border }}
                            >
                              <td className="py-3.5 px-4 font-medium tabular-nums">
                                {classText}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-[13px]">
                                {nameText}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums">
                                {essayList.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className="font-bold"
                                      style={{ color: HOME_THEME.accent }}
                                    >
                                      총 {essayList.length}편
                                    </span>
                                    <span
                                      className="text-[11px]"
                                      style={{ color: HOME_THEME.subtext }}
                                    >
                                      (
                                      {[
                                        dongbaekCount > 0
                                          ? `동백꽃 ${dongbaekCount}`
                                          : null,
                                        hongCount > 0
                                          ? `홍길동전 ${hongCount}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                      )
                                    </span>
                                  </div>
                                ) : (
                                  <span style={{ color: HOME_THEME.subtext }}>
                                    미작성
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums">
                                대화 {chatCount}회 · 스티커 {stu.stickers.length}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums">
                                {qnaPending > 0 ? (
                                  <span
                                    className="font-bold"
                                    style={{ color: HOME_THEME.accent }}
                                  >
                                    대기 {qnaPending}건
                                  </span>
                                ) : qnaAll.length > 0 ? (
                                  <span style={{ color: "#1E7B52" }}>
                                    {qnaAll.length}건 완료
                                  </span>
                                ) : (
                                  <span style={{ color: HOME_THEME.subtext }}>
                                    -
                                  </span>
                                )}
                              </td>
                              <td
                                className="py-3.5 px-4 text-[11px] tabular-nums"
                                style={{ color: HOME_THEME.subtext }}
                              >
                                {formatDateTimeKo(stu.updatedAt)}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectStudent(stu.clientId);
                                  }}
                                  className="min-h-[32px] rounded-full px-3.5 py-1 text-[11px] font-semibold border cursor-pointer hover:bg-black/[0.02]"
                                  style={{
                                    borderColor: HOME_THEME.accent,
                                    color: HOME_THEME.accent,
                                  }}
                                >
                                  기록 보기
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* 모바일 카드 리스트 */}
                  <ul
                    className="md:hidden divide-y"
                    style={{ borderColor: HOME_THEME.border }}
                  >
                    {filteredRosterStudents.map((stu) => {
                      const essayCount = (stu.essays ?? []).filter((e) =>
                        e.content.trim()
                      ).length;
                      const chatCount =
                        stu.messages.filter((m) => m.role === "student")
                          .length + stu.comparisons.length;
                      const qnaPending = teacherQuestions.filter(
                        (q) =>
                          q.clientId === stu.clientId && q.status === "pending"
                      ).length;

                      return (
                        <li
                          key={stu.clientId}
                          className="p-4 flex items-center justify-between gap-3"
                          style={{ borderColor: HOME_THEME.border }}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-bold truncate">
                              {stu.studentLabel}
                            </p>
                            <p
                              className="text-[11px] tabular-nums"
                              style={{ color: HOME_THEME.subtext }}
                            >
                              감상문 {essayCount}편 · 대화 {chatCount}회 · 스티커{" "}
                              {stu.stickers.length}
                              {qnaPending > 0
                                ? ` · 질문 대기 ${qnaPending}`
                                : ""}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectStudent(stu.clientId)}
                            className="min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold border shrink-0 cursor-pointer"
                            style={{
                              borderColor: HOME_THEME.accent,
                              color: HOME_THEME.accent,
                            }}
                          >
                            보기
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )
        ) : null}

        {/* ==================== 2) 선생님께 온 질문함 ==================== */}
        {activeSubTab === "teacher_qna" ? (
          <div className="space-y-4">
            <section
              aria-label="선생님 질문 요약"
              className="grid grid-cols-3 gap-2"
            >
              <div
                className="rounded-2xl bg-white/95 p-3 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                style={{ borderColor: HOME_THEME.border }}
              >
                <p
                  className="text-[11px] font-medium"
                  style={{ color: HOME_THEME.subtext }}
                >
                  전체 질문
                </p>
                <p className="font-display font-bold text-2xl mt-1 tabular-nums">
                  {teacherQuestions.length}
                </p>
              </div>
              <div
                className="rounded-2xl bg-white/95 p-3 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                style={{ borderColor: HOME_THEME.border }}
              >
                <p
                  className="text-[11px] font-medium"
                  style={{ color: HOME_THEME.subtext }}
                >
                  답변 대기
                </p>
                <p
                  className="font-display font-bold text-2xl mt-1 tabular-nums"
                  style={{ color: HOME_THEME.accent }}
                >
                  {pendingQnaCount}
                </p>
              </div>
              <div
                className="rounded-2xl bg-white/95 p-3 border text-center shadow-[0_6px_18px_-12px_rgba(59,42,51,0.14)]"
                style={{ borderColor: HOME_THEME.border }}
              >
                <p
                  className="text-[11px] font-medium"
                  style={{ color: HOME_THEME.subtext }}
                >
                  답변 완료
                </p>
                <p className="font-display font-bold text-2xl mt-1 tabular-nums">
                  {answeredQnaCount}
                </p>
              </div>
            </section>

            {/* 상태 + 주제 + 학생 이름 검색 */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: "all", label: "전체" },
                      { id: "pending", label: "답변 대기" },
                      { id: "answered", label: "답변 완료" },
                    ] as const
                  ).map((item) => {
                    const selected = qnaStatusFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setQnaStatusFilter(item.id)}
                        className="min-h-[38px] rounded-full px-3.5 py-1 text-xs font-semibold border shrink-0 whitespace-nowrap cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: HOME_THEME.accent,
                                borderColor: HOME_THEME.accent,
                                color: "#FFFFFF",
                              }
                            : {
                                backgroundColor: "#FFFFFF",
                                borderColor: HOME_THEME.border,
                                color: HOME_THEME.text,
                              }
                        }
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: "all", label: "주제 전체" },
                      { id: "general", label: "수업 전반" },
                      { id: "dongbaek", label: "「동백꽃」" },
                      { id: "honggildong", label: "「홍길동전」" },
                    ] as const
                  ).map((item) => {
                    const selected = qnaTopicFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setQnaTopicFilter(item.id)}
                        className="min-h-[36px] rounded-full px-3 py-1 text-[11px] font-semibold border shrink-0 whitespace-nowrap cursor-pointer"
                        style={
                          selected
                            ? {
                                backgroundColor: HOME_THEME.light,
                                borderColor: HOME_THEME.accent,
                                color: HOME_THEME.text,
                              }
                            : {
                                backgroundColor: "#FFFFFF",
                                borderColor: HOME_THEME.border,
                                color: HOME_THEME.subtext,
                              }
                        }
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                <label htmlFor="qna-student-search" className="sr-only">
                  질문 학생 또는 내용 검색
                </label>
                <Search
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: HOME_THEME.subtext }}
                  aria-hidden="true"
                />
                <input
                  id="qna-student-search"
                  type="text"
                  value={qnaSearch}
                  onChange={(e) => setQnaSearch(e.target.value)}
                  placeholder="학생 반·이름 또는 질문 내용 검색"
                  className="w-full min-h-[40px] rounded-xl bg-white pl-9 pr-3.5 text-xs border outline-none"
                  style={{
                    borderColor: HOME_THEME.border,
                    color: HOME_THEME.text,
                  }}
                />
              </div>
            </div>

            {filteredTeacherQuestions.length === 0 ? (
              <div
                className="rounded-[24px] bg-white p-6 border text-center space-y-2"
                style={{ borderColor: HOME_THEME.border }}
              >
                <MessageSquareHeart
                  className="w-7 h-7 mx-auto"
                  style={{ color: HOME_THEME.accent }}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold">
                  {teacherQuestions.length === 0
                    ? "아직 학생이 선생님께 보낸 질문이 없어요."
                    : "선택한 조건에 맞는 질문이 없어요."}
                </p>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: HOME_THEME.subtext }}
                >
                  학생들이 앱에서 [선생님께 질문]으로 궁금한 점을 보내면
                  <br />
                  이곳에 실시간으로 모입니다.
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {filteredTeacherQuestions.map((q) => {
                  const draftVal = replyDrafts[q.id] ?? q.teacherReply ?? "";
                  const replyInputId = `teacher-reply-${q.id}`;
                  const isAnswered = q.status === "answered";
                  const isSaving = savingReplyId === q.id;

                  return (
                    <li
                      key={q.id}
                      className="rounded-[24px] bg-white/95 p-4 border space-y-3 shadow-[0_8px_22px_-12px_rgba(59,42,51,0.15)]"
                      style={{ borderColor: HOME_THEME.border }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="font-bold"
                            style={{ color: HOME_THEME.text }}
                          >
                            {q.studentLabel}
                          </span>
                          <span
                            aria-hidden="true"
                            style={{ color: HOME_THEME.subtext }}
                          >
                            ·
                          </span>
                          <span
                            className="font-semibold"
                            style={{ color: HOME_THEME.accent }}
                          >
                            {TOPIC_LABELS[q.topic] ?? "수업 전반"}
                          </span>
                        </div>

                        <span
                          className="inline-flex items-center gap-1 font-semibold shrink-0"
                          style={{
                            color: isAnswered
                              ? "#1E7B52"
                              : HOME_THEME.accent,
                          }}
                        >
                          {isAnswered ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{isAnswered ? "답변 완료" : "답변 대기"}</span>
                        </span>
                      </div>

                      <p
                        className="text-sm font-semibold leading-relaxed"
                        style={{ color: HOME_THEME.text }}
                      >
                        {q.questionText}
                      </p>

                      <div className="space-y-2 pt-1">
                        <label
                          htmlFor={replyInputId}
                          className="block text-[11px] font-bold"
                          style={{ color: HOME_THEME.subtext }}
                        >
                          선생님 답변 (
                          {new Date(q.createdAt).toLocaleString("ko-KR", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          )
                        </label>
                        <textarea
                          id={replyInputId}
                          rows={2}
                          value={draftVal}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="학생에게 보여 줄 답변을 적어 주세요"
                          className="w-full rounded-xl p-2.5 text-xs leading-relaxed border outline-none resize-y"
                          style={{
                            backgroundColor: HOME_THEME.bg,
                            borderColor: HOME_THEME.border,
                            color: HOME_THEME.text,
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isSaving || draftVal.trim().length === 0}
                            onClick={() => handleSaveTeacherReply(q, false)}
                            className="flex-1 min-h-[42px] rounded-full px-4 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                            style={{ backgroundColor: HOME_THEME.accent }}
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {isSaving
                                ? "저장 중..."
                                : q.teacherReply
                                ? "답변 수정"
                                : "답변 보내기"}
                            </span>
                          </button>

                          {!isAnswered ? (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveTeacherReply(q, true)}
                              className="min-h-[42px] rounded-full px-3.5 py-2 text-xs font-semibold border cursor-pointer shrink-0"
                              style={{
                                backgroundColor: "#FFFFFF",
                                borderColor: HOME_THEME.border,
                                color: HOME_THEME.text,
                              }}
                            >
                              확인 표시
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}

        {/* 원문 근거 확인 바텀 시트 */}
        {checkingEvidence ? (
          <EvidenceSheet
            open={Boolean(checkingEvidence)}
            onClose={() => setCheckingEvidence(null)}
            work={WORKS[checkingEvidence.workId]}
            theme={getWorkTheme(checkingEvidence.workId)}
            fullText={getWorkText(checkingEvidence.workId)}
            evidenceQuote={checkingEvidence.quote}
            onOpenFullText={() =>
              setFullTextModal({
                workId: checkingEvidence.workId,
                query: "",
              })
            }
          />
        ) : null}

        {/* 원문 전체 보기 바텀 시트 */}
        {fullTextModal ? (
          <FullTextSheet
            open={Boolean(fullTextModal)}
            onClose={() => setFullTextModal(null)}
            work={WORKS[fullTextModal.workId]}
            theme={getWorkTheme(fullTextModal.workId)}
            fullText={getWorkText(fullTextModal.workId)}
            initialQuery={fullTextModal.query}
          />
        ) : null}
      </div>
    </div>
  );
};
