import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Lock,
  MessageCircleQuestion,
  MessageSquareText,
  Pencil,
  PenLine,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  CHARACTERS,
  WORK_LIST,
  WORKS,
  getCharacterById,
} from "../data/characters";
import { HOME_THEME, getWorkTheme } from "../data/themes";
import type {
  CharacterId,
  ChatMessage,
  ComparisonEntry,
  EmotionStickerId,
  EmotionStickerNote,
  EssayEntry,
  ReflectionNote,
  WorkId,
} from "../types";
import { BottomSheet } from "./BottomSheet";
import { EMOTION_STICKER_MAP, EmotionStickerShape } from "./EmotionStickers";
import {
  CamelliaIllustration,
  CharacterAvatar,
  HongGildongIllustration,
  ThemeTopBand,
} from "./Illustrations";
import { StickerSheet } from "./StickerSheet";

interface JournalScreenProps {
  teacherMode: boolean;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  stickers: EmotionStickerNote[];
  reflections: Record<string, ReflectionNote>;
  essays: EssayEntry[];
  onUpdateReflection: (
    questionId: string,
    field: "evidenceText" | "inferenceText",
    value: string
  ) => void;
  onUpdateComparisonNote: (
    comparisonId: string,
    field: "similarityText" | "differenceText",
    value: string
  ) => void;
  onSaveStickerNote: (payload: {
    id?: string;
    workId: WorkId;
    characterId: CharacterId;
    stickers: EmotionStickerId[];
    evidenceText: string;
    reasonText: string;
  }) => void;
  onSaveEssay: (payload: {
    id?: string;
    workId: WorkId;
    title: string;
    content: string;
  }) => void;
  onDeleteEssay: (essayId: string) => void;
  onGoToBookshelf: () => void;
  onOpenTeacherQuestion: () => void;
  onSyncToTeacher: () => Promise<boolean>;
}

interface QuestionTurn {
  question: ChatMessage;
  reply?: ChatMessage;
}

type WorkJournalTab = "discoveries" | "essay";
type DiscoveryFilter = "all" | CharacterId | "compare";

export const JournalScreen: React.FC<JournalScreenProps> = ({
  teacherMode,
  messages,
  comparisons,
  stickers,
  reflections,
  essays,
  onUpdateReflection,
  onUpdateComparisonNote,
  onSaveStickerNote,
  onSaveEssay,
  onDeleteEssay,
  onGoToBookshelf,
  onOpenTeacherQuestion,
  onSyncToTeacher,
}) => {
  // null = 작품 고르기 첫 화면, WorkId = 해당 작품 전용 감상 기록 페이지
  const [enteredWorkId, setEnteredWorkId] = useState<WorkId | null>(null);
  const [activeTab, setActiveTab] = useState<WorkJournalTab>("discoveries");
  const [discoveryFilter, setDiscoveryFilter] =
    useState<DiscoveryFilter>("all");
  const [editingEssay, setEditingEssay] = useState<{
    id?: string;
    title: string;
    content: string;
  } | null>(null);
  const [confirmDeleteEssayId, setConfirmDeleteEssayId] = useState<
    string | null
  >(null);
  const [syncSuccessNotice, setSyncSuccessNotice] = useState(false);

  // 정리하기 모달 상태 (질문·근거·속마음 1건씩 깔끔하게 작성/수정)
  const [editingTurn, setEditingTurn] = useState<{
    question: ChatMessage;
    reply?: ChatMessage;
    characterName: string;
  } | null>(null);
  const [draftEvidence, setDraftEvidence] = useState("");
  const [draftInference, setDraftInference] = useState("");

  // 비교 메모 모달 상태
  const [editingComparison, setEditingComparison] =
    useState<ComparisonEntry | null>(null);
  const [draftSimilarity, setDraftSimilarity] = useState("");
  const [draftDifference, setDraftDifference] = useState("");

  // 스티커 수정 모달 상태
  const [editingStickerNote, setEditingStickerNote] =
    useState<EmotionStickerNote | null>(null);

  // 작품별 데이터 집계
  const recordsByWork = useMemo(() => {
    const map = {} as Record<
      WorkId,
      {
        turnsByChar: Array<{
          character: (typeof CHARACTERS)[number];
          turns: QuestionTurn[];
          charStickers: EmotionStickerNote[];
        }>;
        workComparisons: ComparisonEntry[];
        totalChatItems: number;
        writtenNotesCount: number;
        workEssays: EssayEntry[];
      }
    >;

    for (const work of WORK_LIST) {
      const workChars = CHARACTERS.filter((c) => c.workId === work.id);
      let writtenNotesCount = 0;
      let totalChatItems = 0;

      const turnsByChar = workChars.map((char) => {
        const thread = messages.filter(
          (m) => m.workId === work.id && m.characterId === char.id
        );
        const turns: QuestionTurn[] = [];
        for (let i = 0; i < thread.length; i++) {
          if (thread[i].role === "student") {
            const next = thread[i + 1];
            const q = thread[i];
            turns.push({
              question: q,
              reply: next && next.role === "character" ? next : undefined,
            });
            totalChatItems += 1;
            const note = reflections[q.id];
            if (note?.evidenceText?.trim() || note?.inferenceText?.trim()) {
              writtenNotesCount += 1;
            }
          }
        }
        const charStickers = stickers.filter(
          (s) => s.workId === work.id && s.characterId === char.id
        );
        totalChatItems += charStickers.length;
        writtenNotesCount += charStickers.length;

        return { character: char, turns, charStickers };
      });

      const workComparisons = comparisons.filter((c) => c.workId === work.id);
      totalChatItems += workComparisons.length;
      for (const comp of workComparisons) {
        if (comp.similarityText?.trim() || comp.differenceText?.trim()) {
          writtenNotesCount += 1;
        }
      }

      const workEssays = essays
        .filter((e) => e.workId === work.id && e.content.trim().length > 0)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

      map[work.id] = {
        turnsByChar,
        workComparisons,
        totalChatItems,
        writtenNotesCount,
        workEssays,
      };
    }

    return map;
  }, [messages, stickers, comparisons, reflections, essays]);

  const hasAnyGlobalContent =
    recordsByWork.dongbaek.totalChatItems > 0 ||
    recordsByWork.dongbaek.workEssays.length > 0 ||
    recordsByWork.honggildong.totalChatItems > 0 ||
    recordsByWork.honggildong.workEssays.length > 0;

  const handleOpenTurnEditor = (
    question: ChatMessage,
    reply: ChatMessage | undefined,
    characterName: string
  ) => {
    const existing = reflections[question.id];
    setDraftEvidence(existing?.evidenceText ?? "");
    setDraftInference(existing?.inferenceText ?? "");
    setEditingTurn({ question, reply, characterName });
  };

  const handleSaveTurnEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTurn) return;
    onUpdateReflection(
      editingTurn.question.id,
      "evidenceText",
      draftEvidence.trim()
    );
    onUpdateReflection(
      editingTurn.question.id,
      "inferenceText",
      draftInference.trim()
    );
    setEditingTurn(null);
  };

  const handleOpenComparisonEditor = (comp: ComparisonEntry) => {
    setDraftSimilarity(comp.similarityText ?? "");
    setDraftDifference(comp.differenceText ?? "");
    setEditingComparison(comp);
  };

  const handleSaveComparisonEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComparison) return;
    onUpdateComparisonNote(
      editingComparison.id,
      "similarityText",
      draftSimilarity.trim()
    );
    onUpdateComparisonNote(
      editingComparison.id,
      "differenceText",
      draftDifference.trim()
    );
    setEditingComparison(null);
  };

  // ==================== 1단계: 작품 고르기 화면 (깔끔한 2개 카드) ====================
  if (!enteredWorkId) {
    return (
      <div
        className="flex-1 flex flex-col"
        style={{ backgroundColor: HOME_THEME.bg, color: HOME_THEME.text }}
      >
        <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-6 sm:py-8 flex-1 flex flex-col justify-between gap-6">
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <h1
                className="font-display font-bold text-[30px] sm:text-[36px] leading-tight"
                style={{ color: HOME_THEME.text }}
              >
                내 감상 기록
              </h1>
              <p
                className="text-xs sm:text-sm mt-1"
                style={{ color: HOME_THEME.subtext }}
              >
                기록을 보고 정리할 작품을 선택해 주세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasAnyGlobalContent ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await onSyncToTeacher();
                    if (ok) {
                      setSyncSuccessNotice(true);
                      window.setTimeout(
                        () => setSyncSuccessNotice(false),
                        3000
                      );
                    }
                  }}
                  className="min-h-[40px] rounded-full bg-white px-4 py-1.5 text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  style={{
                    borderColor: HOME_THEME.accent,
                    color: HOME_THEME.accent,
                  }}
                >
                  {syncSuccessNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>선생님께 전송 완료!</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>선생님께 기록 보내기</span>
                    </>
                  )}
                </button>
              ) : null}

              <button
                type="button"
                onClick={onOpenTeacherQuestion}
                className="md:hidden min-h-[40px] rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold border inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                style={{
                  borderColor: HOME_THEME.border,
                  color: HOME_THEME.accent,
                }}
              >
                <MessageCircleQuestion
                  className="w-3.5 h-3.5"
                  aria-hidden="true"
                />
                <span>선생님 질문</span>
              </button>
            </div>
          </header>

          <main className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch flex-1 content-center">
            {WORK_LIST.map((work) => {
              const wTheme = getWorkTheme(work.id);
              const rec = recordsByWork[work.id];
              const essayCount = rec.workEssays.length;
              const locked =
                work.defaultLocked &&
                !teacherMode &&
                rec.totalChatItems === 0 &&
                essayCount === 0;

              const cardBackground =
                work.id === "dongbaek"
                  ? "linear-gradient(135deg, #FFF7F9 0%, #FFE4EE 100%)"
                  : "linear-gradient(135deg, #F1FAF9 0%, #CEEBE5 100%)";

              return (
                <section
                  key={work.id}
                  aria-label={`${work.title} 감상 기록`}
                  className="rounded-[26px] p-5 sm:p-6 border ring-1 ring-inset ring-white/85 shadow-[0_12px_28px_-18px_rgba(35,16,24,0.2)] flex items-center justify-between gap-4"
                  style={{
                    background: cardBackground,
                    borderColor: wTheme.border,
                    color: wTheme.text,
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div
                      className="flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: wTheme.accent }}
                    >
                      <span>{work.semesterLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{work.author}</span>
                    </div>

                    <h2
                      className="font-display font-bold text-[26px] sm:text-[30px] leading-tight mt-1"
                      style={{ color: wTheme.text }}
                    >
                      「{work.title}」
                    </h2>

                    <p
                      className="text-xs sm:text-[13px] mt-1.5 leading-snug tabular-nums"
                      style={{ color: wTheme.subtext }}
                    >
                      {locked
                        ? "2학기에 열려요"
                        : `정리한 메모 ${rec.writtenNotesCount}건 · 감상문 ${
                            essayCount > 0 ? `${essayCount}편` : "미작성"
                          }`}
                    </p>

                    <div className="mt-4">
                      {locked ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[42px] rounded-full bg-white/85 px-5 py-2 text-xs sm:text-sm font-semibold border inline-flex items-center gap-1.5 cursor-not-allowed whitespace-nowrap"
                          style={{
                            borderColor: wTheme.border,
                            color: wTheme.subtext,
                          }}
                        >
                          <Lock
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>2학기에 열려요</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEnteredWorkId(work.id);
                            setActiveTab("discoveries");
                            setDiscoveryFilter("all");
                            setEditingEssay(null);
                            setConfirmDeleteEssayId(null);
                          }}
                          className="min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(35,16,24,0.28)] transition-transform active:scale-[0.97] hover:opacity-95 cursor-pointer whitespace-nowrap"
                          style={{ backgroundColor: wTheme.accent }}
                        >
                          <span>기록 보기</span>
                          <ArrowRight
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-center">
                    {work.id === "dongbaek" ? (
                      <CamelliaIllustration className="w-22 h-22 sm:w-26 sm:h-26 drop-shadow-[0_6px_12px_rgba(194,37,92,0.12)]" />
                    ) : (
                      <HongGildongIllustration className="w-24 h-22 sm:w-28 sm:h-26 drop-shadow-[0_6px_12px_rgba(15,94,120,0.14)]" />
                    )}
                  </div>
                </section>
              );
            })}
          </main>

          <div className="h-2" />
        </div>
      </div>
    );
  }

  // ==================== 2단계: 선택한 작품 전용 감상 기록 화면 ====================
  const activeWork = WORKS[enteredWorkId];
  const activeTheme = getWorkTheme(enteredWorkId);
  const activeRecord = recordsByWork[enteredWorkId];
  const activeEssays = activeRecord.workEssays;

  // 정리된 항목(보관된 내용)과 아직 정리 안 된 질문 목록을 깔끔하게 분리
  const archivedCards: Array<
    | {
        kind: "reflection";
        id: string;
        character: (typeof CHARACTERS)[number];
        question: ChatMessage;
        reply?: ChatMessage;
        note: ReflectionNote;
      }
    | {
        kind: "sticker";
        id: string;
        character: (typeof CHARACTERS)[number];
        stickerNote: EmotionStickerNote;
      }
    | {
        kind: "comparison";
        id: string;
        comparison: ComparisonEntry;
      }
  > = [];

  const unorganizedTurns: Array<{
    character: (typeof CHARACTERS)[number];
    question: ChatMessage;
    reply?: ChatMessage;
  }> = [];

  const unorganizedComparisons: ComparisonEntry[] = [];

  for (const { character, turns, charStickers } of activeRecord.turnsByChar) {
    if (discoveryFilter !== "all" && discoveryFilter !== character.id) {
      continue;
    }
    for (const { question, reply } of turns) {
      const note = reflections[question.id];
      if (note?.evidenceText?.trim() || note?.inferenceText?.trim()) {
        archivedCards.push({
          kind: "reflection",
          id: `ref-${question.id}`,
          character,
          question,
          reply,
          note,
        });
      } else {
        unorganizedTurns.push({ character, question, reply });
      }
    }
    for (const st of charStickers) {
      archivedCards.push({
        kind: "sticker",
        id: `stk-${st.id}`,
        character,
        stickerNote: st,
      });
    }
  }

  if (discoveryFilter === "all" || discoveryFilter === "compare") {
    for (const comp of activeRecord.workComparisons) {
      if (comp.similarityText?.trim() || comp.differenceText?.trim()) {
        archivedCards.push({
          kind: "comparison",
          id: `cmp-${comp.id}`,
          comparison: comp,
        });
      } else {
        unorganizedComparisons.push(comp);
      }
    }
  }

  const workCharacters = CHARACTERS.filter((c) => c.workId === enteredWorkId);

  return (
    <div
      className="flex-1 flex flex-col"
      style={{ backgroundColor: activeTheme.bg, color: activeTheme.text }}
    >
      <ThemeTopBand theme={activeTheme} />

      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-4 sm:pt-6 pb-10 flex-1 flex flex-col gap-5">
        {/* 상단: 내 감상 기록으로 돌아가기 + 작품 제목 + 영역 탭 */}
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setEnteredWorkId(null)}
              className="min-h-[40px] -ml-2 px-3 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold hover:bg-black/5 cursor-pointer"
              style={{ color: activeTheme.text }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>내 감상 기록</span>
            </button>

            <button
              type="button"
              onClick={onOpenTeacherQuestion}
              className="md:hidden min-h-[38px] rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold border inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
              style={{
                borderColor: activeTheme.border,
                color: activeTheme.accent,
              }}
            >
              <MessageCircleQuestion
                className="w-3.5 h-3.5"
                aria-hidden="true"
              />
              <span>선생님 질문</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span
                className="text-xs font-bold"
                style={{ color: activeTheme.accent }}
              >
                {activeWork.semesterLabel} · {activeWork.author}
              </span>
              <h1
                className="font-display font-bold text-[28px] sm:text-[34px] leading-tight"
                style={{ color: activeTheme.text }}
              >
                「{activeWork.title}」
              </h1>
            </div>

            {/* 2개 핵심 탭: 채팅으로 알게 된 내용 / 감상문 */}
            <div
              className="p-1.5 rounded-full bg-white/95 border grid grid-cols-2 gap-1.5 w-full sm:w-auto sm:min-w-[320px] shadow-2xs"
              style={{ borderColor: activeTheme.border }}
              role="tablist"
              aria-label={`「${activeWork.title}」 기록 보기 방식`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "discoveries"}
                onClick={() => {
                  setActiveTab("discoveries");
                  setEditingEssay(null);
                  setConfirmDeleteEssayId(null);
                }}
                className="min-h-[40px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                style={
                  activeTab === "discoveries"
                    ? {
                        backgroundColor: activeTheme.accent,
                        color: "#FFFFFF",
                      }
                    : { color: activeTheme.subtext }
                }
              >
                <MessageSquareText
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
                <span>채팅으로 알게 된 내용</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "essay"}
                onClick={() => setActiveTab("essay")}
                className="min-h-[40px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                style={
                  activeTab === "essay"
                    ? {
                        backgroundColor: activeTheme.accent,
                        color: "#FFFFFF",
                      }
                    : { color: activeTheme.subtext }
                }
              >
                <PenLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>감상문 ({activeEssays.length})</span>
              </button>
            </div>
          </div>
        </header>

        {/* ==================== 탭 A: 채팅으로 알게 된 내용 (깔끔한 보관 카드) ==================== */}
        {activeTab === "discoveries" ? (
          <div className="space-y-6">
            {/* 인물별 / 비교 깔끔한 필터 */}
            {activeRecord.totalChatItems > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setDiscoveryFilter("all")}
                  className="min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                  style={
                    discoveryFilter === "all"
                      ? {
                          backgroundColor: activeTheme.accent,
                          borderColor: activeTheme.accent,
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "#FFFFFF",
                          borderColor: activeTheme.border,
                          color: activeTheme.text,
                        }
                  }
                >
                  전체
                </button>
                {workCharacters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDiscoveryFilter(c.id)}
                    className="min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                    style={
                      discoveryFilter === c.id
                        ? {
                            backgroundColor: activeTheme.accent,
                            borderColor: activeTheme.accent,
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: activeTheme.border,
                            color: activeTheme.text,
                          }
                    }
                  >
                    {c.name}
                  </button>
                ))}
                {activeRecord.workComparisons.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setDiscoveryFilter("compare")}
                    className="min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                    style={
                      discoveryFilter === "compare"
                        ? {
                            backgroundColor: activeTheme.accent,
                            borderColor: activeTheme.accent,
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: "#FFFFFF",
                            borderColor: activeTheme.border,
                            color: activeTheme.text,
                          }
                    }
                  >
                    같이 물어보기 비교
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* 아직 대화 자체를 안 한 경우 */}
            {activeRecord.totalChatItems === 0 ? (
              <div
                className="rounded-[24px] bg-white/95 p-8 border text-center space-y-3"
                style={{ borderColor: activeTheme.border }}
              >
                <p className="text-sm font-bold">
                  아직 「{activeWork.title}」 인물과 나눈 대화가 없어요.
                </p>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: activeTheme.subtext }}
                >
                  책장에서 「{activeWork.title}」 인물에게 말을 걸고 알게 된
                  내용을 여기에 차곡차곡 보관해 보세요.
                </p>
                <button
                  type="button"
                  onClick={onGoToBookshelf}
                  className="min-h-[42px] rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  책장으로 가기
                </button>
              </div>
            ) : (
              <>
                {/* 1) 내가 깔끔하게 정리해 보관한 카드 목록 */}
                <section
                  aria-label="정리해 보관한 내용"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between px-0.5">
                    <h2
                      className="text-xs sm:text-sm font-bold"
                      style={{ color: activeTheme.accent }}
                    >
                      내가 정리한 내용 ({archivedCards.length})
                    </h2>
                  </div>

                  {archivedCards.length === 0 ? (
                    <div
                      className="rounded-[22px] bg-white/85 p-5 border text-center"
                      style={{ borderColor: activeTheme.border }}
                    >
                      <p
                        className="text-xs sm:text-sm leading-relaxed"
                        style={{ color: activeTheme.subtext }}
                      >
                        아직 정리해 둔 메모가 없어요. 아래 대화 목록에서{" "}
                        <strong style={{ color: activeTheme.text }}>
                          정리하기
                        </strong>
                        를 눌러 나만의 생각을 깔끔하게 기록해 보세요.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {archivedCards.map((item) => {
                        if (item.kind === "reflection") {
                          return (
                            <article
                              key={item.id}
                              className="rounded-[22px] bg-white/95 p-4 sm:p-5 border flex flex-col justify-between gap-3 shadow-[0_8px_20px_-14px_rgba(35,16,24,0.14)]"
                              style={{ borderColor: activeTheme.border }}
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <CharacterAvatar
                                      characterId={item.character.id}
                                      avatarChar={item.character.avatarChar}
                                      name={item.character.name}
                                      lightBg={activeTheme.light}
                                      textColor={activeTheme.text}
                                      sizeClass="w-7 h-7"
                                    />
                                    <span className="text-xs font-bold truncate">
                                      {item.character.name}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenTurnEditor(
                                        item.question,
                                        item.reply,
                                        item.character.name
                                      )
                                    }
                                    className="min-h-[30px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                    style={{
                                      borderColor: activeTheme.border,
                                      color: activeTheme.accent,
                                    }}
                                  >
                                    <Pencil
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                    <span>수정</span>
                                  </button>
                                </div>

                                <p className="text-xs sm:text-[13px] font-bold leading-snug">
                                  Q. {item.question.text}
                                </p>

                                {item.note.evidenceText?.trim() ? (
                                  <div
                                    className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                    style={{ backgroundColor: activeTheme.bg }}
                                  >
                                    <span
                                      className="font-bold mr-1.5"
                                      style={{ color: activeTheme.accent }}
                                    >
                                      작품 속 근거
                                    </span>
                                    <span>{item.note.evidenceText}</span>
                                  </div>
                                ) : null}

                                {item.note.inferenceText?.trim() ? (
                                  <div
                                    className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                    style={{ backgroundColor: activeTheme.bg }}
                                  >
                                    <span
                                      className="font-bold mr-1.5"
                                      style={{ color: activeTheme.accent }}
                                    >
                                      알게 된 내용
                                    </span>
                                    <span>{item.note.inferenceText}</span>
                                  </div>
                                ) : null}
                              </div>
                            </article>
                          );
                        }

                        if (item.kind === "sticker") {
                          const st = item.stickerNote;
                          return (
                            <article
                              key={item.id}
                              className="rounded-[22px] bg-white/95 p-4 sm:p-5 border flex flex-col justify-between gap-3 shadow-[0_8px_20px_-14px_rgba(35,16,24,0.14)]"
                              style={{ borderColor: activeTheme.border }}
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <CharacterAvatar
                                      characterId={item.character.id}
                                      avatarChar={item.character.avatarChar}
                                      name={item.character.name}
                                      lightBg={activeTheme.light}
                                      textColor={activeTheme.text}
                                      sizeClass="w-7 h-7"
                                    />
                                    <span className="text-xs font-bold truncate">
                                      {item.character.name} · 마음 스티커
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setEditingStickerNote(st)}
                                    className="min-h-[30px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                    style={{
                                      borderColor: activeTheme.border,
                                      color: activeTheme.accent,
                                    }}
                                  >
                                    <Pencil
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                    <span>수정</span>
                                  </button>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                  {st.stickers.map((sid) => {
                                    const def = EMOTION_STICKER_MAP[sid];
                                    if (!def) return null;
                                    return (
                                      <span
                                        key={sid}
                                        className="rounded-xl px-2.5 py-1 border inline-flex items-center gap-1.5 text-xs font-bold"
                                        style={{
                                          backgroundColor: def.bg,
                                          borderColor: activeTheme.border,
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

                                {st.evidenceText?.trim() ? (
                                  <div
                                    className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                    style={{ backgroundColor: activeTheme.bg }}
                                  >
                                    <span
                                      className="font-bold mr-1.5"
                                      style={{ color: activeTheme.accent }}
                                    >
                                      근거
                                    </span>
                                    <span>{st.evidenceText}</span>
                                  </div>
                                ) : null}

                                {st.reasonText?.trim() ? (
                                  <div
                                    className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                    style={{ backgroundColor: activeTheme.bg }}
                                  >
                                    <span
                                      className="font-bold mr-1.5"
                                      style={{ color: activeTheme.accent }}
                                    >
                                      이유
                                    </span>
                                    <span>{st.reasonText}</span>
                                  </div>
                                ) : null}
                              </div>
                            </article>
                          );
                        }

                        // comparison
                        const comp = item.comparison;
                        return (
                          <article
                            key={item.id}
                            className="rounded-[22px] bg-white/95 p-4 sm:p-5 border flex flex-col justify-between gap-3 shadow-[0_8px_20px_-14px_rgba(35,16,24,0.14)]"
                            style={{ borderColor: activeTheme.border }}
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="text-xs font-bold truncate"
                                  style={{ color: activeTheme.accent }}
                                >
                                  같이 비교 ·{" "}
                                  {comp.characterIds
                                    .map(
                                      (id) => getCharacterById(id)?.name ?? id
                                    )
                                    .join(" · ")}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenComparisonEditor(comp)
                                  }
                                  className="min-h-[30px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                  style={{
                                    borderColor: activeTheme.border,
                                    color: activeTheme.accent,
                                  }}
                                >
                                  <Pencil
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                  <span>수정</span>
                                </button>
                              </div>

                              <p className="text-xs sm:text-[13px] font-bold leading-snug">
                                Q. {comp.questionText}
                              </p>

                              {comp.similarityText?.trim() ? (
                                <div
                                  className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                  style={{ backgroundColor: activeTheme.bg }}
                                >
                                  <span
                                    className="font-bold mr-1.5"
                                    style={{ color: activeTheme.accent }}
                                  >
                                    같은 점
                                  </span>
                                  <span>{comp.similarityText}</span>
                                </div>
                              ) : null}

                              {comp.differenceText?.trim() ? (
                                <div
                                  className="rounded-xl px-3 py-2 text-xs leading-relaxed"
                                  style={{ backgroundColor: activeTheme.bg }}
                                >
                                  <span
                                    className="font-bold mr-1.5"
                                    style={{ color: activeTheme.accent }}
                                  >
                                    다른 점
                                  </span>
                                  <span>{comp.differenceText}</span>
                                </div>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* 2) 아직 정리하지 않은 질문/비교 (슬림한 한 줄 리스트) */}
                {unorganizedTurns.length > 0 ||
                unorganizedComparisons.length > 0 ? (
                  <section
                    aria-label="아직 정리하지 않은 대화"
                    className="space-y-2.5"
                  >
                    <h2
                      className="text-xs font-bold px-0.5"
                      style={{ color: activeTheme.subtext }}
                    >
                      아직 정리하지 않은 질문 (
                      {unorganizedTurns.length + unorganizedComparisons.length})
                    </h2>

                    <div
                      className="rounded-[22px] bg-white/85 border divide-y overflow-hidden"
                      style={{ borderColor: activeTheme.border }}
                    >
                      {unorganizedTurns.map(({ character, question, reply }) => (
                        <div
                          key={question.id}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                          style={{ borderColor: activeTheme.border }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CharacterAvatar
                              characterId={character.id}
                              avatarChar={character.avatarChar}
                              name={character.name}
                              lightBg={activeTheme.light}
                              textColor={activeTheme.text}
                              sizeClass="w-7 h-7"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                <span
                                  className="font-bold mr-1.5"
                                  style={{ color: activeTheme.accent }}
                                >
                                  {character.name}
                                </span>
                                {question.text}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleOpenTurnEditor(
                                question,
                                reply,
                                character.name
                              )
                            }
                            className="min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold border shrink-0 whitespace-nowrap cursor-pointer hover:bg-black/2"
                            style={{
                              borderColor: activeTheme.accent,
                              color: activeTheme.accent,
                            }}
                          >
                            정리하기
                          </button>
                        </div>
                      ))}

                      {unorganizedComparisons.map((comp) => (
                        <div
                          key={comp.id}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                          style={{ borderColor: activeTheme.border }}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              <span
                                className="font-bold mr-1.5"
                                style={{ color: activeTheme.accent }}
                              >
                                같이 비교 (
                                {comp.characterIds
                                  .map((id) => getCharacterById(id)?.name ?? id)
                                  .join("·")}
                                )
                              </span>
                              {comp.questionText}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenComparisonEditor(comp)}
                            className="min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold border shrink-0 whitespace-nowrap cursor-pointer hover:bg-black/2"
                            style={{
                              borderColor: activeTheme.accent,
                              color: activeTheme.accent,
                            }}
                          >
                            정리하기
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* ==================== 탭 B: 감상문 (여러 편 날짜별 보관 ↔ 새 작성/수정) ==================== */}
        {activeTab === "essay" ? (
          !editingEssay ? (
            <section
              aria-label={`「${activeWork.title}」 내 감상문 목록`}
              className="space-y-4"
            >
              <div
                className="rounded-[24px] bg-white/95 p-5 sm:p-6 border shadow-[0_10px_28px_-16px_rgba(35,16,24,0.16)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                style={{ borderColor: activeTheme.border }}
              >
                <div>
                  <h2
                    className="font-display font-bold text-xl sm:text-2xl"
                    style={{ color: activeTheme.text }}
                  >
                    「{activeWork.title}」 감상문
                  </h2>
                  <p
                    className="text-xs mt-0.5 tabular-nums"
                    style={{ color: activeTheme.subtext }}
                  >
                    {activeEssays.length > 0
                      ? `총 ${activeEssays.length}편이 날짜별로 보관되어 있어요`
                      : "인물과 나눈 대화를 떠올리며 첫 감상문을 작성해 보세요"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteEssayId(null);
                    setEditingEssay({ title: "", content: "" });
                  }}
                  className="min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95 shrink-0"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>새 감상문 쓰기</span>
                </button>
              </div>

              {activeEssays.length === 0 ? (
                <div
                  className="rounded-[24px] bg-white/95 p-8 border text-center space-y-2"
                  style={{ borderColor: activeTheme.border }}
                >
                  <p
                    className="text-sm font-semibold"
                    style={{ color: activeTheme.text }}
                  >
                    아직 작성한 감상문이 없어요.
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: activeTheme.subtext }}
                  >
                    오른쪽 위의 <strong>새 감상문 쓰기</strong>를 누르면 채팅에서
                    정리한 내용을 보며 여러 편을 날짜별로 기록할 수 있어요.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeEssays.map((essay, idx) => {
                    const orderNum = activeEssays.length - idx;
                    const createdLabel = new Date(
                      essay.createdAt
                    ).toLocaleString("ko-KR", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    const isEdited =
                      essay.updatedAt &&
                      essay.updatedAt !== essay.createdAt &&
                      Math.abs(
                        new Date(essay.updatedAt).getTime() -
                          new Date(essay.createdAt).getTime()
                      ) > 1000;
                    const editedLabel = isEdited
                      ? new Date(essay.updatedAt).toLocaleString("ko-KR", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : null;

                    return (
                      <article
                        key={essay.id}
                        className="rounded-[24px] bg-white/95 p-5 sm:p-7 border shadow-[0_10px_28px_-16px_rgba(35,16,24,0.14)] space-y-4"
                        style={{ borderColor: activeTheme.border }}
                      >
                        <div
                          className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 border-b pb-3.5"
                          style={{ borderColor: activeTheme.border }}
                        >
                          <div className="space-y-1 min-w-0">
                            <h3
                              className="font-display font-bold text-lg sm:text-xl leading-snug"
                              style={{ color: activeTheme.text }}
                            >
                              {essay.title.trim() || `${orderNum}번째 감상문`}
                            </h3>
                            <div
                              className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums"
                              style={{ color: activeTheme.subtext }}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Calendar
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: activeTheme.accent }}
                                  aria-hidden="true"
                                />
                                <span>작성일: {createdLabel}</span>
                              </span>
                              {editedLabel ? (
                                <span>· 수정: {editedLabel}</span>
                              ) : null}
                              <span>
                                ·{" "}
                                {essay.content.trim().length.toLocaleString("ko-KR")}
                                자
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteEssayId(null);
                                setEditingEssay({
                                  id: essay.id,
                                  title: essay.title,
                                  content: essay.content,
                                });
                              }}
                              className="min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                              style={{
                                borderColor: activeTheme.border,
                                color: activeTheme.accent,
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>고치기</span>
                            </button>

                            {confirmDeleteEssayId === essay.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteEssay(essay.id);
                                    setConfirmDeleteEssayId(null);
                                  }}
                                  className="min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                                  style={{ backgroundColor: activeTheme.accent }}
                                >
                                  삭제 확인
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteEssayId(null)}
                                  className="min-h-[34px] rounded-full px-2.5 py-1 text-xs font-semibold border cursor-pointer"
                                  style={{
                                    borderColor: activeTheme.border,
                                    color: activeTheme.subtext,
                                  }}
                                >
                                  취소
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEssayId(essay.id)}
                                className="min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                style={{
                                  borderColor: activeTheme.border,
                                  color: activeTheme.subtext,
                                }}
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>삭제</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <p
                          className="text-sm sm:text-[15px] leading-8 whitespace-pre-wrap"
                          style={{ color: activeTheme.text }}
                        >
                          {essay.content}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* 왼쪽: 내가 정리한 내용만 깔끔히 참고 */}
              <aside
                aria-label="참고할 내 정리"
                className="lg:col-span-5 rounded-[24px] bg-white/95 p-4 sm:p-5 border flex flex-col gap-3"
                style={{ borderColor: activeTheme.border }}
              >
                <h2
                  className="text-xs sm:text-sm font-bold flex items-center gap-1.5"
                  style={{ color: activeTheme.accent }}
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>내가 정리해 둔 내용 (참고)</span>
                </h2>

                {archivedCards.length === 0 ? (
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: activeTheme.subtext }}
                  >
                    아직 정리해 둔 메모가 없어요. '채팅으로 알게 된 내용'에서
                    질문을 정리하면 여기에도 함께 보입니다.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-60 lg:max-h-[420px] overflow-y-auto pr-1">
                    {archivedCards.map((item) => {
                      if (item.kind === "reflection") {
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl p-3 text-xs space-y-1"
                            style={{ backgroundColor: activeTheme.bg }}
                          >
                            <p
                              className="font-bold"
                              style={{ color: activeTheme.accent }}
                            >
                              {item.character.name} · {item.question.text}
                            </p>
                            {item.note.evidenceText ? (
                              <p>근거: {item.note.evidenceText}</p>
                            ) : null}
                            {item.note.inferenceText ? (
                              <p>알게 된 점: {item.note.inferenceText}</p>
                            ) : null}
                          </div>
                        );
                      }
                      if (item.kind === "sticker") {
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl p-3 text-xs space-y-1"
                            style={{ backgroundColor: activeTheme.bg }}
                          >
                            <p
                              className="font-bold"
                              style={{ color: activeTheme.accent }}
                            >
                              {item.character.name} ·{" "}
                              {item.stickerNote.stickers
                                .map(
                                  (sid) => EMOTION_STICKER_MAP[sid]?.label ?? sid
                                )
                                .join(", ")}
                            </p>
                            {item.stickerNote.reasonText ? (
                              <p>이유: {item.stickerNote.reasonText}</p>
                            ) : null}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl p-3 text-xs space-y-1"
                          style={{ backgroundColor: activeTheme.bg }}
                        >
                          <p
                            className="font-bold"
                            style={{ color: activeTheme.accent }}
                          >
                            비교 · {item.comparison.questionText}
                          </p>
                          {item.comparison.similarityText ? (
                            <p>같은 점: {item.comparison.similarityText}</p>
                          ) : null}
                          {item.comparison.differenceText ? (
                            <p>다른 점: {item.comparison.differenceText}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </aside>

              {/* 오른쪽: 집중 감상문 작성/수정 폼 */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!editingEssay.content.trim()) return;
                  onSaveEssay({
                    id: editingEssay.id,
                    workId: enteredWorkId,
                    title: editingEssay.title.trim(),
                    content: editingEssay.content.trim(),
                  });
                  setEditingEssay(null);
                }}
                aria-label="감상문 쓰기"
                className="lg:col-span-7 rounded-[24px] bg-white/95 p-4 sm:p-5 border flex flex-col gap-3 shadow-[0_8px_20px_-14px_rgba(35,16,24,0.14)]"
                style={{ borderColor: activeTheme.border }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base sm:text-lg">
                    「{activeWork.title}」{" "}
                    {editingEssay.id ? "감상문 고치기" : "새 감상문 쓰기"}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingEssay(null)}
                      className="min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: "#FFFFFF",
                        borderColor: activeTheme.border,
                        color: activeTheme.subtext,
                      }}
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={editingEssay.content.trim().length === 0}
                      className="min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                      style={{ backgroundColor: activeTheme.accent }}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>저장하기</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`essay-title-${enteredWorkId}`}
                    className="block text-xs font-bold mb-1"
                    style={{ color: activeTheme.subtext }}
                  >
                    제목 (선택)
                  </label>
                  <input
                    id={`essay-title-${enteredWorkId}`}
                    type="text"
                    maxLength={60}
                    value={editingEssay.title}
                    onChange={(e) =>
                      setEditingEssay((prev) =>
                        prev ? { ...prev, title: e.target.value } : prev
                      )
                    }
                    placeholder="예: 점순이의 속마음을 생각하며"
                    className="w-full min-h-[42px] rounded-xl px-3.5 text-sm border outline-none"
                    style={{
                      backgroundColor: activeTheme.bg,
                      borderColor: activeTheme.border,
                      color: activeTheme.text,
                    }}
                  />
                </div>

                <div className="flex-1 flex flex-col">
                  <label
                    htmlFor={`essay-textarea-${enteredWorkId}`}
                    className="block text-xs font-bold mb-1"
                    style={{ color: activeTheme.subtext }}
                  >
                    감상문 내용
                  </label>
                  <textarea
                    id={`essay-textarea-${enteredWorkId}`}
                    rows={11}
                    value={editingEssay.content}
                    onChange={(e) =>
                      setEditingEssay((prev) =>
                        prev ? { ...prev, content: e.target.value } : prev
                      )
                    }
                    placeholder={`「${activeWork.title}」 인물들과 나눈 대화를 떠올리며 내 생각과 느낌을 자유롭게 적어 보세요.`}
                    className="w-full flex-1 min-h-[240px] lg:min-h-[340px] rounded-2xl p-4 text-sm sm:text-[15px] leading-7 border outline-none resize-y"
                    style={{
                      backgroundColor: activeTheme.bg,
                      borderColor: activeTheme.border,
                      color: activeTheme.text,
                    }}
                  />
                </div>

                <div
                  className="flex items-center justify-between text-xs"
                  style={{ color: activeTheme.subtext }}
                >
                  <span>저장하기를 누르면 작성 날짜와 함께 보관됩니다</span>
                  <span className="tabular-nums">
                    {editingEssay.content.length.toLocaleString("ko-KR")}자
                  </span>
                </div>
              </form>
            </div>
          )
        ) : null}
      </div>

      {/* 질문 1건 정리하기 바텀 시트 */}
      <BottomSheet
        open={Boolean(editingTurn)}
        onClose={() => setEditingTurn(null)}
        title={
          editingTurn ? `${editingTurn.characterName}와의 대화 정리` : "정리하기"
        }
        subtitle={editingTurn ? `Q. ${editingTurn.question.text}` : undefined}
        theme={activeTheme}
      >
        {editingTurn ? (
          <form onSubmit={handleSaveTurnEditor} className="space-y-4">
            {editingTurn.reply ? (
              <div
                className="rounded-2xl p-3.5 border text-xs leading-relaxed"
                style={{
                  backgroundColor: activeTheme.bg,
                  borderColor: activeTheme.border,
                }}
              >
                <p
                  className="font-bold mb-1"
                  style={{ color: activeTheme.accent }}
                >
                  {editingTurn.characterName}의 대답
                </p>
                <p>{editingTurn.reply.text}</p>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="sheet-evidence-input"
                className="block text-xs font-bold mb-1.5"
              >
                작품 속 근거
              </label>
              <input
                id="sheet-evidence-input"
                type="text"
                value={draftEvidence}
                onChange={(e) => setDraftEvidence(e.target.value)}
                placeholder="작품에 나온 말이나 행동을 짧게 적어 보세요"
                className="w-full min-h-[44px] rounded-xl px-3.5 py-2 text-sm border outline-none"
                style={{
                  backgroundColor: activeTheme.bg,
                  borderColor: activeTheme.border,
                  color: activeTheme.text,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="sheet-inference-input"
                className="block text-xs font-bold mb-1.5"
              >
                채팅으로 알게 된 내용 · 인물의 속마음
              </label>
              <textarea
                id="sheet-inference-input"
                rows={3}
                value={draftInference}
                onChange={(e) => setDraftInference(e.target.value)}
                placeholder="대화를 통해 새롭게 알게 된 점이나 인물의 마음을 적어 보세요"
                className="w-full rounded-xl p-3.5 text-sm leading-relaxed border outline-none resize-y"
                style={{
                  backgroundColor: activeTheme.bg,
                  borderColor: activeTheme.border,
                  color: activeTheme.text,
                }}
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingTurn(null)}
                className="flex-1 min-h-[44px] rounded-full text-sm font-semibold border cursor-pointer"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: activeTheme.border,
                  color: activeTheme.subtext,
                }}
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: activeTheme.accent }}
              >
                저장하기
              </button>
            </div>
          </form>
        ) : null}
      </BottomSheet>

      {/* 비교 1건 정리하기 바텀 시트 */}
      <BottomSheet
        open={Boolean(editingComparison)}
        onClose={() => setEditingComparison(null)}
        title="같이 물어보기 비교 정리"
        subtitle={
          editingComparison
            ? `Q. ${editingComparison.questionText}`
            : undefined
        }
        theme={activeTheme}
      >
        {editingComparison ? (
          <form onSubmit={handleSaveComparisonEditor} className="space-y-4">
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {editingComparison.answers.map((ans) => (
                <div
                  key={ans.characterId}
                  className="rounded-2xl p-3 border text-xs leading-relaxed"
                  style={{
                    backgroundColor: activeTheme.bg,
                    borderColor: activeTheme.border,
                  }}
                >
                  <p
                    className="font-bold mb-0.5"
                    style={{ color: activeTheme.accent }}
                  >
                    {getCharacterById(ans.characterId)?.name ?? ans.characterId}
                  </p>
                  <p>{ans.answer}</p>
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="sheet-comp-sim"
                className="block text-xs font-bold mb-1.5"
              >
                {editingComparison.characterIds.length >= 3 ? "세" : "두"} 인물의
                같은 점
              </label>
              <textarea
                id="sheet-comp-sim"
                rows={2}
                value={draftSimilarity}
                onChange={(e) => setDraftSimilarity(e.target.value)}
                placeholder="닮은 생각이나 처지를 적어 보세요"
                className="w-full rounded-xl p-3 text-sm leading-relaxed border outline-none resize-y"
                style={{
                  backgroundColor: activeTheme.bg,
                  borderColor: activeTheme.border,
                  color: activeTheme.text,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="sheet-comp-diff"
                className="block text-xs font-bold mb-1.5"
              >
                {editingComparison.characterIds.length >= 3 ? "세" : "두"} 인물의
                다른 점
              </label>
              <textarea
                id="sheet-comp-diff"
                rows={2}
                value={draftDifference}
                onChange={(e) => setDraftDifference(e.target.value)}
                placeholder="서로 다른 마음이나 입장을 적어 보세요"
                className="w-full rounded-xl p-3 text-sm leading-relaxed border outline-none resize-y"
                style={{
                  backgroundColor: activeTheme.bg,
                  borderColor: activeTheme.border,
                  color: activeTheme.text,
                }}
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingComparison(null)}
                className="flex-1 min-h-[44px] rounded-full text-sm font-semibold border cursor-pointer"
                style={{
                  backgroundColor: "#FFFFFF",
                  borderColor: activeTheme.border,
                  color: activeTheme.subtext,
                }}
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: activeTheme.accent }}
              >
                저장하기
              </button>
            </div>
          </form>
        ) : null}
      </BottomSheet>

      {/* 저장된 마음 스티커 수정 바텀 시트 */}
      {editingStickerNote ? (
        <StickerSheet
          open={Boolean(editingStickerNote)}
          onClose={() => setEditingStickerNote(null)}
          work={WORKS[editingStickerNote.workId]}
          character={getCharacterById(editingStickerNote.characterId)!}
          theme={getWorkTheme(editingStickerNote.workId)}
          initialNote={editingStickerNote}
          onSave={(payload) => {
            onSaveStickerNote({
              ...payload,
              workId: editingStickerNote.workId,
              characterId: editingStickerNote.characterId,
            });
          }}
        />
      ) : null}
    </div>
  );
};
