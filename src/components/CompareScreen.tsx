import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Flag,
  HelpCircle,
  MessageCircleQuestion,
  NotebookPen,
  Send,
  Users,
} from "lucide-react";
import {
  MAX_QUESTIONS_PER_CHARACTER,
  QUESTION_HINT_CHIPS,
  WORKS,
  getCharacterById,
  getCharactersByWork,
} from "../data/characters";
import { getWorkTheme } from "../data/themes";
import type {
  CharacterId,
  ChatMessage,
  ComparisonAnswer,
  ComparisonEntry,
  WorkId,
} from "../types";
import { countStudentQuestions } from "../utils/storage";
import { CharacterAvatar, ThemeTopBand } from "./Illustrations";
import { EvidenceSheet, FullTextSheet } from "./WorkTextSheets";

interface CompareScreenProps {
  authToken: string;
  workId: WorkId;
  characterIds: CharacterId[];
  fullText: string;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  onAddComparison: (entry: ComparisonEntry) => void;
  onUpdateComparisonNote: (
    comparisonId: string,
    field: "similarityText" | "differenceText",
    value: string
  ) => void;
  onReportComparisonAnswer: (
    comparisonId: string,
    characterId: CharacterId
  ) => void;
  onSwitchCharacter: (characterId: CharacterId) => void;
  onBackToCharacters: () => void;
  onGoToJournal: () => void;
  onOpenTeacherQuestion: () => void;
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("ko-KR", {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export const CompareScreen: React.FC<CompareScreenProps> = ({
  authToken,
  workId,
  characterIds,
  fullText,
  messages,
  comparisons,
  onAddComparison,
  onUpdateComparisonNote,
  onReportComparisonAnswer,
  onSwitchCharacter,
  onBackToCharacters,
  onGoToJournal,
  onOpenTeacherQuestion,
}) => {
  const work = WORKS[workId];
  const theme = getWorkTheme(workId);
  const workCharacters = getCharactersByWork(workId);
  const targetChars = characterIds
    .map((id) => getCharacterById(id)!)
    .filter(Boolean);
  const groupCountLabel = targetChars.length >= 3 ? "세 인물" : "두 인물";
  const countWord = targetChars.length >= 3 ? "세" : "두";

  const counts = targetChars.map((c) =>
    countStudentQuestions(messages, workId, c.id, comparisons)
  );
  const isLimitReached = counts.some(
    (cnt) => cnt >= MAX_QUESTIONS_PER_CHARACTER
  );
  const hasFullText = fullText.trim().length > 0;

  const targetIdSet = new Set(targetChars.map((c) => c.id));
  const groupComparisons = comparisons.filter(
    (c) =>
      c.workId === workId &&
      c.characterIds.length === targetChars.length &&
      c.characterIds.every((id) => targetIdSet.has(id))
  );

  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [evidenceModalQuote, setEvidenceModalQuote] = useState<string | null>(
    null
  );
  const [fullTextOpen, setFullTextOpen] = useState(false);
  const [activeHintNote, setActiveHintNote] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [groupComparisons.length, isLoading]);

  const getCharacterHistory = (targetCharId: CharacterId) => {
    const items: Array<{ role: "user" | "model"; text: string }> = [];
    for (const m of messages) {
      if (m.workId === workId && m.characterId === targetCharId) {
        items.push({
          role: m.role === "student" ? "user" : "model",
          text: m.text,
        });
      }
    }
    for (const c of comparisons) {
      if (c.workId === workId && c.characterIds.includes(targetCharId)) {
        const ans = c.answers.find((a) => a.characterId === targetCharId);
        if (ans) {
          items.push({ role: "user", text: c.questionText });
          items.push({ role: "model", text: ans.answer });
        }
      }
    }
    return items.slice(-20);
  };

  const requestCharacterReply = async (
    targetChar: (typeof targetChars)[number],
    question: string,
    signal: AbortSignal
  ): Promise<ComparisonAnswer> => {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      signal,
      body: JSON.stringify({
        workId,
        workTitle: work.title,
        characterName: targetChar.name,
        characterBaseInfo: targetChar.baseInfo,
        eraStyle: targetChar.eraStyle,
        fullText,
        history: getCharacterHistory(targetChar.id),
        userMessage: question,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.answer) {
      throw new Error(
        typeof data.error === "string" && data.error.trim().length > 0
          ? data.error
          : "잠시 뒤에 다시 물어봐 주세요."
      );
    }

    return {
      characterId: targetChar.id,
      answer: data.answer,
      status: data.status === "not_in_text" ? "not_in_text" : "grounded",
      evidenceQuote: data.evidence_quote ?? "",
      evidenceVerified: Boolean(data.evidenceVerified),
      reported: false,
    };
  };

  const submitCompareQuestion = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading || isLimitReached || !hasFullText) {
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const replies = await Promise.all(
        targetChars.map((ch) =>
          requestCharacterReply(ch, trimmed, controller.signal)
        )
      );

      const now = new Date().toISOString();
      const entry: ComparisonEntry = {
        id: `cmp-${Date.now()}`,
        workId,
        characterIds: targetChars.map((c) => c.id),
        questionText: trimmed,
        answers: replies,
        similarityText: "",
        differenceText: "",
        createdAt: now,
        updatedAt: now,
      };

      onAddComparison(entry);
      setInputValue("");
      setActiveHintNote(null);
    } catch (err) {
      const msg =
        err instanceof Error &&
        err.name !== "AbortError" &&
        err.message &&
        /[가-힣]/.test(err.message)
          ? err.message
          : "잠시 뒤에 다시 물어봐 주세요.";
      setErrorMessage(msg);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCompareQuestion();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitCompareQuestion();
    }
  };

  const lastComparison =
    groupComparisons.length > 0
      ? groupComparisons[groupComparisons.length - 1]
      : undefined;

  const groupRoomTitle = targetChars.map((c) => c.name).join(" · ");
  const starterSampleQuestions = targetChars
    .map((c) => c.starterQuestions[0])
    .filter(Boolean);

  return (
    <div
      className="flex-1 min-h-0 flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <ThemeTopBand theme={theme} />

      {/* 단일 메신저 창 프레임 (좌측 대화방 목록 + 우측 단체 채팅방) */}
      <div
        className="flex-1 min-h-0 w-full max-w-5xl mx-auto lg:my-4 flex lg:rounded-[26px] lg:border lg:bg-white lg:shadow-[0_14px_34px_-18px_rgba(35,16,24,0.16)] lg:overflow-hidden"
        style={{ borderColor: theme.border }}
      >
        {/* 데스크톱 왼쪽 메신저 대화방 목록 */}
        <aside
          className="hidden lg:flex lg:w-68 shrink-0 flex-col border-r bg-white"
          style={{ borderColor: theme.border }}
        >
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={onBackToCharacters}
              className="min-h-[36px] -ml-1.5 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold hover:bg-black/5 cursor-pointer"
              style={{ color: theme.text }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>「{work.title}」</span>
            </button>
            <span
              className="text-[11px] font-semibold"
              style={{ color: theme.accent }}
            >
              대화방
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
            {/* 현재 활성화된 단체 대화방 */}
            <div
              className="w-full rounded-2xl px-3 py-2.5 flex items-center gap-2.5 text-left"
              style={{ backgroundColor: theme.bg }}
            >
              <div className="flex items-center -space-x-2.5 shrink-0">
                {targetChars.map((c) => (
                  <div key={c.id} className="rounded-full ring-2 ring-white">
                    <CharacterAvatar
                      characterId={c.id}
                      avatarChar={c.avatarChar}
                      name={c.name}
                      lightBg={theme.light}
                      textColor={theme.text}
                      sizeClass="w-7 h-7"
                    />
                  </div>
                ))}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="text-xs font-bold truncate"
                    style={{ color: theme.accent }}
                  >
                    {groupRoomTitle}
                  </span>
                  <span
                    className="text-[10px] font-semibold shrink-0"
                    style={{ color: theme.accent }}
                  >
                    단체
                  </span>
                </div>
                <p
                  className="text-[11px] truncate mt-0.5"
                  style={{ color: theme.subtext }}
                >
                  {lastComparison
                    ? lastComparison.questionText
                    : "함께 대화하는 중"}
                </p>
              </div>
            </div>

            <div className="pt-2 pb-1 px-2">
              <span
                className="text-[10px] font-bold"
                style={{ color: theme.subtext }}
              >
                1:1 대화방으로 이동
              </span>
            </div>

            {workCharacters.map((c) => {
              const cMessages = messages.filter(
                (m) => m.workId === workId && m.characterId === c.id
              );
              const cLast =
                cMessages.length > 0
                  ? cMessages[cMessages.length - 1]
                  : undefined;
              const cCount = countStudentQuestions(
                messages,
                workId,
                c.id,
                comparisons
              );

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSwitchCharacter(c.id)}
                  className="w-full rounded-2xl px-3 py-2 flex items-center gap-2.5 text-left transition-colors hover:bg-black/3 cursor-pointer"
                >
                  <CharacterAvatar
                    characterId={c.id}
                    avatarChar={c.avatarChar}
                    name={c.name}
                    lightBg={theme.light}
                    textColor={theme.text}
                    sizeClass="w-9 h-9"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-bold truncate"
                        style={{ color: theme.text }}
                      >
                        {c.name}
                      </span>
                      <span
                        className="text-[10px] font-semibold tabular-nums shrink-0"
                        style={{ color: theme.subtext }}
                      >
                        {cCount}/{MAX_QUESTIONS_PER_CHARACTER}
                      </span>
                    </div>
                    <p
                      className="text-[11px] truncate mt-0.5"
                      style={{ color: theme.subtext }}
                    >
                      {cLast ? cLast.text : c.shortIntro}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="p-3 border-t space-y-2"
            style={{ borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={onGoToJournal}
              className="w-full min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95"
              style={{ backgroundColor: theme.accent }}
            >
              <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>내 감상 기록</span>
            </button>

            <button
              type="button"
              onClick={onOpenTeacherQuestion}
              className="w-full min-h-[38px] rounded-full bg-white px-3 py-1.5 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-black/2"
              style={{ borderColor: theme.border, color: theme.text }}
            >
              <MessageCircleQuestion className="w-3.5 h-3.5" aria-hidden="true" />
              <span>선생님께 질문하기</span>
            </button>
          </div>
        </aside>

        {/* 오른쪽 단체 채팅 본문 영역 */}
        <section
          aria-label={`${groupRoomTitle} 함께 대화방`}
          className="flex-1 min-w-0 min-h-0 flex flex-col"
          style={{ backgroundColor: theme.bg }}
        >
          {/* 단체 채팅방 헤더 */}
          <header
            className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 border-b bg-white/95 shrink-0"
            style={{ borderColor: theme.border }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackToCharacters}
                aria-label="인물 선택으로 돌아가기"
                className="lg:hidden min-w-[40px] min-h-[40px] -ml-1.5 rounded-full flex items-center justify-center hover:bg-black/5 cursor-pointer shrink-0"
                style={{ color: theme.text }}
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* 겹친 인물 아바타 */}
              <div className="flex items-center -space-x-3 shrink-0">
                {targetChars.map((c) => (
                  <div key={c.id} className="rounded-full ring-2 ring-white">
                    <CharacterAvatar
                      characterId={c.id}
                      avatarChar={c.avatarChar}
                      name={c.name}
                      lightBg={theme.light}
                      textColor={theme.text}
                      sizeClass="w-8 h-8 sm:w-9 sm:h-9"
                    />
                  </div>
                ))}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1
                    className="font-display font-bold text-base sm:text-lg truncate"
                    style={{ color: theme.text }}
                  >
                    {groupRoomTitle}
                  </h1>
                  <span
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold shrink-0"
                    style={{ color: theme.accent }}
                  >
                    <Users className="w-3 h-3" aria-hidden="true" />
                    <span>{targetChars.length}</span>
                  </span>
                </div>
                <p
                  className="text-[11px] truncate"
                  style={{ color: theme.subtext }}
                >
                  같이 물어보기 · 각각{" "}
                  {counts
                    .map((cnt) => `${cnt}/${MAX_QUESTIONS_PER_CHARACTER}`)
                    .join(" · ")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setFullTextOpen(true)}
                className="min-h-[36px] rounded-full bg-white px-3 py-1 text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                style={{ borderColor: theme.border, color: theme.text }}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>원문</span>
              </button>

              <button
                type="button"
                onClick={onOpenTeacherQuestion}
                aria-label="선생님께 질문하기"
                className="lg:hidden min-w-[36px] min-h-[36px] rounded-full bg-white border flex items-center justify-center cursor-pointer"
                style={{ borderColor: theme.border, color: theme.accent }}
              >
                <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* 단체 채팅 스트림 영역 (세로 순서) */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
            <div className="flex justify-center">
              <span
                className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium border"
                style={{ borderColor: theme.border, color: theme.subtext }}
              >
                한 번 질문하면 {groupCountLabel}이 차례로 답장해요
              </span>
            </div>

            {!hasFullText ? (
              <div
                className="rounded-[24px] bg-white p-5 border text-center max-w-md mx-auto"
                style={{ borderColor: theme.border }}
              >
                <p
                  className="text-sm font-semibold"
                  style={{ color: theme.text }}
                >
                  작품 원문이 아직 입력되지 않았어요. 교사 모드에서 입력해 주세요.
                </p>
              </div>
            ) : null}

            {/* 첫 입장 시 인물들이 세로로 차례차례 인사 말풍선을 띄우는 채팅 시작 화면 */}
            {hasFullText && groupComparisons.length === 0 && !isLoading ? (
              <div className="space-y-4">
                <div className="flex flex-col gap-3">
                  {targetChars.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col items-start gap-1.5 animate-bubble-in"
                    >
                      <div className="flex items-center gap-1.5 pl-0.5">
                        <CharacterAvatar
                          characterId={c.id}
                          avatarChar={c.avatarChar}
                          name={c.name}
                          lightBg={theme.light}
                          textColor={theme.text}
                          sizeClass="w-6 h-6"
                        />
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: theme.text }}
                        >
                          {c.name}
                        </span>
                      </div>
                      <div
                        className="max-w-[84%] sm:max-w-[74%] rounded-[20px] rounded-tl-[4px] bg-white px-4 py-3 text-[13.5px] leading-relaxed border shadow-[0_6px_16px_-12px_rgba(35,16,24,0.12)]"
                        style={{ borderColor: theme.border, color: theme.text }}
                      >
                        {c.greetingLine}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-1 flex flex-col items-center gap-2">
                  <p className="text-[11px]" style={{ color: theme.subtext }}>
                    아래 질문을 누르거나 직접 {groupCountLabel}에게 말을 걸어 보세요
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {starterSampleQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          setInputValue(q);
                          inputRef.current?.focus();
                        }}
                        className="min-h-[36px] rounded-full bg-white px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors hover:bg-white/80"
                        style={{ borderColor: theme.border, color: theme.text }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {/* 질문 -> 인물별 세로 답장 -> 간편 비교 메모 스트림 */}
            {groupComparisons.map((entry) => {
              const simId = `compare-sim-${entry.id}`;
              const diffId = `compare-diff-${entry.id}`;
              const timeText = formatMessageTime(entry.createdAt);

              return (
                <section
                  key={entry.id}
                  className="space-y-4 animate-bubble-in"
                  aria-label={`함께 물어본 질문: ${entry.questionText}`}
                >
                  {/* 학생 질문 말풍선 (우측 정렬 + 시간) */}
                  <div className="flex items-end justify-end gap-1.5">
                    {timeText ? (
                      <span
                        className="text-[10px] tabular-nums pb-0.5 shrink-0"
                        style={{ color: theme.subtext }}
                      >
                        {timeText}
                      </span>
                    ) : null}
                    <div
                      className="max-w-[80%] sm:max-w-[70%] rounded-[20px] rounded-tr-[4px] px-4 py-2.5 text-sm leading-relaxed text-white shadow-[0_6px_16px_-10px_rgba(35,16,24,0.3)] whitespace-pre-wrap"
                      style={{ backgroundColor: theme.accent }}
                    >
                      {entry.questionText}
                    </div>
                  </div>

                  {/* 인물들의 채팅 말풍선 세로 순서대로 배치 */}
                  <div className="flex flex-col gap-3.5">
                    {entry.answers.map((ans) => {
                      const charDef = getCharacterById(ans.characterId);
                      const isNotInText = ans.status === "not_in_text";
                      const canShowEvidence =
                        !isNotInText && Boolean(ans.evidenceVerified);
                      const unverifiedGrounded =
                        !isNotInText && !ans.evidenceVerified;

                      return (
                        <div
                          key={ans.characterId}
                          className="flex flex-col items-start gap-1.5"
                        >
                          <div className="flex items-center gap-1.5 pl-0.5">
                            <CharacterAvatar
                              characterId={ans.characterId}
                              avatarChar={charDef?.avatarChar ?? "?"}
                              name={charDef?.name ?? ans.characterId}
                              lightBg={theme.light}
                              textColor={theme.text}
                              sizeClass="w-6 h-6"
                            />
                            <span
                              className="text-[11px] font-bold"
                              style={{ color: theme.text }}
                            >
                              {charDef?.name ?? ans.characterId}
                            </span>
                          </div>

                          <div className="flex items-end gap-1.5 max-w-full">
                            <div
                              className="max-w-[84%] sm:max-w-[74%] rounded-[20px] rounded-tl-[4px] bg-white px-4 py-3 text-sm leading-relaxed border shadow-[0_6px_18px_-12px_rgba(35,16,24,0.14)]"
                              style={{
                                borderColor: theme.border,
                                color: theme.text,
                              }}
                            >
                              <p className="whitespace-pre-wrap">
                                {ans.answer}
                              </p>

                              {isNotInText ? (
                                <p
                                  className="mt-2 pt-2 border-t text-[11px] leading-snug"
                                  style={{
                                    borderColor: theme.border,
                                    color: theme.subtext,
                                  }}
                                >
                                  작품에 없는 내용이에요. 단서를 모아 직접
                                  추론해 보세요.
                                </p>
                              ) : null}

                              {unverifiedGrounded ? (
                                <p
                                  className="mt-1.5 text-[11px] leading-snug"
                                  style={{ color: theme.subtext }}
                                >
                                  근거 문장을 확인하지 못했어요. 원문에서 직접
                                  찾아보세요.
                                </p>
                              ) : null}
                            </div>

                            {timeText ? (
                              <span
                                className="text-[10px] tabular-nums pb-0.5 shrink-0"
                                style={{ color: theme.subtext }}
                              >
                                {timeText}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pl-0.5">
                            {canShowEvidence && ans.evidenceQuote ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidenceModalQuote(ans.evidenceQuote)
                                }
                                className="min-h-[32px] rounded-full bg-white px-3 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                style={{
                                  borderColor: theme.accent,
                                  color: theme.accent,
                                }}
                              >
                                <BookOpen
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>근거 보기</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setFullTextOpen(true)}
                                className="min-h-[32px] rounded-full bg-white px-3 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer hover:bg-black/2"
                                style={{
                                  borderColor: theme.accent,
                                  color: theme.accent,
                                }}
                              >
                                <BookOpen
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>작품에서 단서 찾기</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={Boolean(ans.reported)}
                              onClick={() =>
                                onReportComparisonAnswer(
                                  entry.id,
                                  ans.characterId
                                )
                              }
                              className="min-h-[32px] px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:cursor-default"
                              style={{
                                color: ans.reported
                                  ? theme.accent
                                  : theme.subtext,
                              }}
                            >
                              <Flag className="w-3 h-3" aria-hidden="true" />
                              <span>
                                {ans.reported ? "신고 저장됨" : "작품과 달라요"}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 대화 흐름을 해치지 않는 가벼운 인라인 비교 메모 바 */}
                  <div
                    className="rounded-2xl bg-white/75 px-3.5 py-2.5 border space-y-2"
                    style={{ borderColor: theme.border }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: theme.accent }}
                      >
                        같은 점 · 다른 점 메모
                      </span>
                      <span
                        className="text-[10px]"
                        style={{ color: theme.subtext }}
                      >
                        자동 저장됨
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor={simId}
                          className="block text-[11px] font-semibold mb-1"
                          style={{ color: theme.text }}
                        >
                          {countWord} 인물의 같은 점
                        </label>
                        <textarea
                          id={simId}
                          rows={1}
                          value={entry.similarityText}
                          onChange={(e) =>
                            onUpdateComparisonNote(
                              entry.id,
                              "similarityText",
                              e.target.value
                            )
                          }
                          placeholder="닮은 생각이나 상황을 짧게 적어 보세요"
                          className="w-full rounded-xl px-3 py-2 text-xs leading-relaxed border outline-none resize-y min-h-[38px]"
                          style={{
                            backgroundColor: "#FFFFFF",
                            borderColor: theme.border,
                            color: theme.text,
                          }}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={diffId}
                          className="block text-[11px] font-semibold mb-1"
                          style={{ color: theme.text }}
                        >
                          {countWord} 인물의 다른 점
                        </label>
                        <textarea
                          id={diffId}
                          rows={1}
                          value={entry.differenceText}
                          onChange={(e) =>
                            onUpdateComparisonNote(
                              entry.id,
                              "differenceText",
                              e.target.value
                            )
                          }
                          placeholder="다른 감정이나 입장 차이를 짧게 적어 보세요"
                          className="w-full rounded-xl px-3 py-2 text-xs leading-relaxed border outline-none resize-y min-h-[38px]"
                          style={{
                            backgroundColor: "#FFFFFF",
                            borderColor: theme.border,
                            color: theme.text,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}

            {/* 인물들 동시 타이핑 인디케이터 (세로 순서) */}
            {isLoading ? (
              <div className="flex flex-col gap-3 animate-bubble-in">
                {targetChars.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col items-start gap-1.5"
                  >
                    <div className="flex items-center gap-1.5 pl-0.5">
                      <CharacterAvatar
                        characterId={c.id}
                        avatarChar={c.avatarChar}
                        name={c.name}
                        lightBg={theme.light}
                        textColor={theme.text}
                        sizeClass="w-6 h-6"
                      />
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: theme.text }}
                      >
                        {c.name}
                      </span>
                    </div>
                    <div
                      className="rounded-[20px] rounded-tl-[4px] bg-white px-4 py-3 border shadow-[0_6px_16px_-10px_rgba(35,16,24,0.14)] inline-flex items-center gap-1.5"
                      style={{ borderColor: theme.border }}
                      aria-label={`${c.name}가 답장을 쓰고 있어요`}
                    >
                      <span
                        className="w-2 h-2 rounded-full animate-typing-dot"
                        style={{
                          backgroundColor: theme.accent,
                          animationDelay: "0ms",
                        }}
                      />
                      <span
                        className="w-2 h-2 rounded-full animate-typing-dot"
                        style={{
                          backgroundColor: theme.accent,
                          animationDelay: "180ms",
                        }}
                      />
                      <span
                        className="w-2 h-2 rounded-full animate-typing-dot"
                        style={{
                          backgroundColor: theme.accent,
                          animationDelay: "360ms",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {isLimitReached ? (
              <div
                className="rounded-[22px] bg-white p-4 border text-center space-y-2.5 max-w-lg mx-auto"
                style={{ borderColor: theme.accent }}
              >
                <p
                  className="text-xs sm:text-sm font-semibold"
                  style={{ color: theme.text }}
                >
                  인물별 질문 20회를 모두 사용한 인물이 있어요. 내 감상 기록에서
                  비교 내용을 정리해 볼까요?
                </p>
                <button
                  type="button"
                  onClick={onGoToJournal}
                  className="min-h-[42px] rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  내 감상 기록으로 가기
                </button>
              </div>
            ) : null}

            <div ref={scrollEndRef} />
          </div>

          {/* 하단 메신저 입력창 */}
          <div
            className="shrink-0 px-3.5 sm:px-5 pt-2.5 pb-3 border-t space-y-2 bg-white/95"
            style={{ borderColor: theme.border }}
          >
            {errorMessage ? (
              <p
                role="alert"
                className="text-xs font-semibold text-center py-1 rounded-xl"
                style={{ backgroundColor: theme.light, color: theme.text }}
              >
                {errorMessage}
              </p>
            ) : null}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span
                className="text-[11px] font-bold shrink-0 inline-flex items-center gap-1 pr-1"
                style={{ color: theme.accent }}
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                질문 힌트
              </span>
              {QUESTION_HINT_CHIPS.map((hint) => (
                <button
                  key={hint}
                  type="button"
                  onClick={() => {
                    setActiveHintNote(hint);
                    inputRef.current?.focus();
                  }}
                  className="min-h-[32px] rounded-full px-3 py-1 text-[11px] font-medium border shrink-0 whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      activeHintNote === hint ? theme.light : theme.bg,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                >
                  {hint}
                </button>
              ))}
            </div>

            {activeHintNote ? (
              <p className="text-[11px] px-1" style={{ color: theme.subtext }}>
                힌트: {activeHintNote} (아래 입력창에 내 말로 직접 적어 보세요)
              </p>
            ) : null}

            <form onSubmit={handleSubmit} className="flex items-end gap-2">
              <label htmlFor="compare-question-input" className="sr-only">
                {groupCountLabel}에게 같이 보낼 질문
              </label>
              <textarea
                ref={inputRef}
                id="compare-question-input"
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={!hasFullText || isLimitReached || isLoading}
                placeholder={`${groupRoomTitle}에게 같은 질문을 적어 보세요`}
                className="flex-1 min-w-0 min-h-[44px] max-h-28 rounded-[22px] px-4 py-2.5 text-sm leading-snug border outline-none resize-none disabled:opacity-60"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
              <button
                type="submit"
                disabled={
                  !hasFullText ||
                  isLimitReached ||
                  isLoading ||
                  inputValue.trim().length === 0
                }
                className="min-h-[44px] rounded-full px-5 py-2 text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
                style={{ backgroundColor: theme.accent }}
              >
                <span>보내기</span>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* 근거 보기 바텀 시트 */}
      <EvidenceSheet
        open={evidenceModalQuote !== null}
        onClose={() => setEvidenceModalQuote(null)}
        work={work}
        theme={theme}
        fullText={fullText}
        evidenceQuote={evidenceModalQuote ?? ""}
        onOpenFullText={() => setFullTextOpen(true)}
      />

      {/* 원문 전체 보기 바텀 시트 */}
      <FullTextSheet
        open={fullTextOpen}
        onClose={() => setFullTextOpen(false)}
        work={work}
        theme={theme}
        fullText={fullText}
      />
    </div>
  );
};
