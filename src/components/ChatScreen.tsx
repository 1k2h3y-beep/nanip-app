import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Flag,
  Heart,
  HelpCircle,
  MessageCircleQuestion,
  Send,
  Users,
} from "lucide-react";
import {
  MAX_QUESTIONS_PER_CHARACTER,
  QUESTION_HINT_CHIPS,
  QUESTION_LIMIT_WARNING_THRESHOLD,
  WORKS,
  getCharacterById,
  getCharactersByWork,
} from "../data/characters";
import { getWorkTheme } from "../data/themes";
import type {
  CharacterId,
  ChatMessage,
  ComparisonEntry,
  EmotionStickerId,
  WorkId,
} from "../types";
import { countStudentQuestions } from "../utils/storage";
import { CharacterAvatar, ThemeTopBand } from "./Illustrations";
import { StickerSheet } from "./StickerSheet";
import { EvidenceSheet, FullTextSheet } from "./WorkTextSheets";

interface ChatScreenProps {
  authToken: string;
  workId: WorkId;
  characterId: CharacterId;
  fullText: string;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  onAddTurn: (studentMsg: ChatMessage, characterMsg: ChatMessage) => void;
  onReportMessage: (messageId: string, questionText: string) => void;
  onSaveStickerNote: (payload: {
    id?: string;
    workId: WorkId;
    characterId: CharacterId;
    stickers: EmotionStickerId[];
    evidenceText: string;
    reasonText: string;
  }) => void;
  onSwitchCharacter: (characterId: CharacterId) => void;
  onStartCompare: (characterIds: CharacterId[]) => void;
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

export const ChatScreen: React.FC<ChatScreenProps> = ({
  authToken,
  workId,
  characterId,
  fullText,
  messages,
  comparisons,
  onAddTurn,
  onReportMessage,
  onSaveStickerNote,
  onSwitchCharacter,
  onStartCompare,
  onBackToCharacters,
  onGoToJournal,
  onOpenTeacherQuestion,
}) => {
  const work = WORKS[workId];
  const character = getCharacterById(characterId)!;
  const workCharacters = getCharactersByWork(workId);
  const theme = getWorkTheme(workId);

  const threadMessages = useMemo(
    () =>
      messages.filter(
        (m) => m.workId === workId && m.characterId === characterId
      ),
    [messages, workId, characterId]
  );

  const chatAskedCount = threadMessages.filter(
    (m) => m.role === "student"
  ).length;
  const totalAskedCount = countStudentQuestions(
    messages,
    workId,
    characterId,
    comparisons
  );
  const isLimitReached = totalAskedCount >= MAX_QUESTIONS_PER_CHARACTER;
  const isNearLimit = totalAskedCount >= QUESTION_LIMIT_WARNING_THRESHOLD;
  const canOrganizeEmotion = chatAskedCount >= 3;
  const hasFullText = fullText.trim().length > 0;

  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeHintNote, setActiveHintNote] = useState<string | null>(null);
  const [evidenceModalQuote, setEvidenceModalQuote] = useState<string | null>(
    null
  );
  const [fullTextOpen, setFullTextOpen] = useState(false);
  const [stickerSheetOpen, setStickerSheetOpen] = useState(false);
  const [stickerSavedBanner, setStickerSavedBanner] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages.length, isLoading, characterId]);

  useEffect(() => {
    setStickerSavedBanner(false);
    setErrorMessage(null);
    setActiveHintNote(null);
  }, [characterId]);

  const handleApplyStarterQuestion = (question: string) => {
    setInputValue(question);
    setActiveHintNote(null);
    inputRef.current?.focus();
  };

  const handleHintClick = (hint: string) => {
    setActiveHintNote(hint);
    inputRef.current?.focus();
  };

  const submitQuestion = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading || isLimitReached || !hasFullText) {
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    const history = threadMessages.map((m) => ({
      role: m.role === "student" ? ("user" as const) : ("model" as const),
      text: m.text,
    }));

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          workId,
          workTitle: work.title,
          characterName: character.name,
          characterBaseInfo: character.baseInfo,
          eraStyle: character.eraStyle,
          fullText,
          history,
          userMessage: trimmed,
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

      const now = new Date().toISOString();
      const studentMsg: ChatMessage = {
        id: `msg-${Date.now()}-s`,
        workId,
        characterId,
        role: "student",
        text: trimmed,
        createdAt: now,
      };
      const characterMsg: ChatMessage = {
        id: `msg-${Date.now()}-c`,
        workId,
        characterId,
        role: "character",
        text: data.answer,
        createdAt: new Date(Date.now() + 1).toISOString(),
        status: data.status === "not_in_text" ? "not_in_text" : "grounded",
        evidenceQuote: data.evidence_quote ?? "",
        evidenceVerified: Boolean(data.evidenceVerified),
      };

      onAddTurn(studentMsg, characterMsg);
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
    await submitQuestion();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitQuestion();
    }
  };

  const findPrecedingQuestion = (index: number): string => {
    for (let i = index - 1; i >= 0; i--) {
      if (threadMessages[i].role === "student") {
        return threadMessages[i].text;
      }
    }
    return "";
  };

  const groupCompareIds: CharacterId[] = workCharacters.map((c) => c.id);
  const groupCompareLabel =
    workCharacters.length >= 3 ? "세 인물 같이 물어보기" : "두 인물 같이 물어보기";

  return (
    <div
      className="flex-1 min-h-0 flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <ThemeTopBand theme={theme} />

      {/* 단일 메신저 창 컨테이너 (데스크톱 좌측 대화목록 + 우측 채팅방) */}
      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto lg:my-4 flex lg:rounded-[26px] lg:border lg:bg-white lg:shadow-[0_14px_34px_-18px_rgba(35,16,24,0.16)] lg:overflow-hidden"
        style={{ borderColor: theme.border }}
      >
        {/* 데스크톱 왼쪽 메신저 대화방 목록 패널 */}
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
            {workCharacters.map((c) => {
              const isActive = c.id === character.id;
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
                  className="w-full rounded-2xl px-3 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? theme.bg : "transparent",
                  }}
                >
                  <CharacterAvatar
                    characterId={c.id}
                    avatarChar={c.avatarChar}
                    name={c.name}
                    lightBg={theme.light}
                    textColor={theme.text}
                    sizeClass="w-10 h-10"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-bold truncate"
                        style={{ color: isActive ? theme.accent : theme.text }}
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

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onStartCompare(groupCompareIds)}
                className="w-full min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-black/2"
                style={{ borderColor: theme.border, color: theme.accent }}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{groupCompareLabel}</span>
              </button>
            </div>
          </div>

          <div
            className="p-3 border-t space-y-2"
            style={{ borderColor: theme.border }}
          >
            <button
              type="button"
              disabled={!canOrganizeEmotion}
              onClick={() => setStickerSheetOpen(true)}
              className="w-full min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              style={
                canOrganizeEmotion
                  ? {
                      backgroundColor: theme.accent,
                      borderColor: theme.accent,
                      color: "#FFFFFF",
                    }
                  : {
                      backgroundColor: "#FFFFFF",
                      borderColor: theme.border,
                      color: theme.subtext,
                    }
              }
            >
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {canOrganizeEmotion
                  ? "마음 정리하기"
                  : `마음 정리 (${chatAskedCount}/3)`}
              </span>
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

        {/* 오른쪽 채팅 본문 영역 */}
        <section
          aria-label={`${character.name}와 대화`}
          className="flex-1 min-w-0 min-h-0 flex flex-col"
          style={{ backgroundColor: theme.bg }}
        >
          {/* 깔끔한 1줄 채팅 헤더 */}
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

              <CharacterAvatar
                characterId={character.id}
                avatarChar={character.avatarChar}
                name={character.name}
                lightBg={theme.light}
                textColor={theme.text}
                sizeClass="w-10 h-10"
              />

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1
                    className="font-display font-bold text-lg truncate"
                    style={{ color: theme.text }}
                  >
                    {character.name}
                  </h1>
                  <span
                    className="text-[11px] font-medium shrink-0"
                    style={{ color: theme.subtext }}
                  >
                    · AI 인물
                  </span>
                </div>
                <p
                  className="text-[11px] truncate"
                  style={{ color: theme.subtext }}
                >
                  {character.shortIntro}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: theme.subtext }}
              >
                {totalAskedCount} / {MAX_QUESTIONS_PER_CHARACTER}
              </span>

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

          {/* 모바일 마음 정리하기 슬림 줄 */}
          <div
            className="lg:hidden px-4 py-1.5 shrink-0 border-b bg-white/75 flex items-center justify-between gap-2"
            style={{ borderColor: theme.border }}
          >
            <span
              className="text-[11px] font-medium truncate"
              style={{ color: theme.subtext }}
            >
              {canOrganizeEmotion
                ? "대화 내용으로 마음을 정리해 보세요"
                : `질문 3개부터 마음 정리가 열려요 (${chatAskedCount}/3)`}
            </span>
            <button
              type="button"
              disabled={!canOrganizeEmotion}
              onClick={() => setStickerSheetOpen(true)}
              className="min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold border inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={
                canOrganizeEmotion
                  ? {
                      backgroundColor: theme.accent,
                      borderColor: theme.accent,
                      color: "#FFFFFF",
                    }
                  : {
                      backgroundColor: "#FFFFFF",
                      borderColor: theme.border,
                      color: theme.subtext,
                    }
              }
            >
              <Heart className="w-3 h-3" aria-hidden="true" />
              <span>마음 정리</span>
            </button>
          </div>

          {stickerSavedBanner ? (
            <div
              className="mx-4 mt-2.5 rounded-2xl bg-white px-4 py-2 border flex items-center justify-between gap-2 text-xs shrink-0"
              style={{ borderColor: theme.accent, color: theme.text }}
            >
              <span className="font-semibold">
                마음 스티커가 감상 기록에 저장되었어요!
              </span>
              <button
                type="button"
                onClick={onGoToJournal}
                className="font-bold underline cursor-pointer shrink-0"
                style={{ color: theme.accent }}
              >
                보러 가기
              </button>
            </div>
          ) : null}

          {/* 대화 스크롤 영역 */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
            <div className="flex justify-center">
              <span
                className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium border"
                style={{ borderColor: theme.border, color: theme.subtext }}
              >
                작품 근거 안에서만 답해요 · 근거가 없으면 모른다고 말해요
              </span>
            </div>

            {!hasFullText ? (
              <div
                className="rounded-[24px] bg-white p-5 border text-center my-4 max-w-md mx-auto"
                style={{ borderColor: theme.border }}
              >
                <p
                  className="text-sm font-semibold leading-relaxed"
                  style={{ color: theme.text }}
                >
                  작품 원문이 아직 입력되지 않았어요.
                  <br />
                  교사 모드에서 입력해 주세요.
                </p>
                <button
                  type="button"
                  onClick={onBackToCharacters}
                  className="mt-3 min-h-[42px] rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  돌아가기
                </button>
              </div>
            ) : null}

            {hasFullText && threadMessages.length === 0 ? (
              <div className="py-4 sm:py-6 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto">
                <CharacterAvatar
                  characterId={character.id}
                  avatarChar={character.avatarChar}
                  name={character.name}
                  lightBg={theme.light}
                  textColor={theme.text}
                  sizeClass="w-16 h-16"
                />
                <div className="space-y-1">
                  <p
                    className="text-sm sm:text-base font-bold"
                    style={{ color: theme.text }}
                  >
                    “{character.greetingLine}”
                  </p>
                  <p className="text-xs" style={{ color: theme.subtext }}>
                    아래 질문을 누르거나 직접 궁금한 점을 적어 보세요
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  {character.starterQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleApplyStarterQuestion(q)}
                      className="min-h-[36px] rounded-full bg-white px-3.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors hover:bg-white/80"
                      style={{ borderColor: theme.border, color: theme.text }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {threadMessages.map((msg, idx) => {
              const timeText = formatMessageTime(msg.createdAt);

              if (msg.role === "student") {
                return (
                  <div
                    key={msg.id}
                    className="flex items-end justify-end gap-1.5 animate-bubble-in"
                  >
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
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const isNotInText = msg.status === "not_in_text";
              const canShowEvidence =
                !isNotInText && Boolean(msg.evidenceVerified);
              const unverifiedGrounded = !isNotInText && !msg.evidenceVerified;

              return (
                <div
                  key={msg.id}
                  className="flex flex-col items-start gap-1.5 animate-bubble-in"
                >
                  <div className="flex items-center gap-1.5 pl-0.5">
                    <CharacterAvatar
                      characterId={character.id}
                      avatarChar={character.avatarChar}
                      name={character.name}
                      lightBg={theme.light}
                      textColor={theme.text}
                      sizeClass="w-6 h-6"
                    />
                    <span
                      className="text-[11px] font-bold"
                      style={{ color: theme.text }}
                    >
                      {character.name}
                    </span>
                  </div>

                  <div className="flex items-end gap-1.5 max-w-full">
                    <div
                      className="max-w-[84%] sm:max-w-[74%] rounded-[20px] rounded-tl-[4px] bg-white px-4 py-3 text-sm leading-relaxed border shadow-[0_6px_18px_-12px_rgba(35,16,24,0.14)]"
                      style={{ borderColor: theme.border, color: theme.text }}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {isNotInText ? (
                        <p
                          className="mt-2 pt-2 border-t text-[11px] leading-snug"
                          style={{
                            borderColor: theme.border,
                            color: theme.subtext,
                          }}
                        >
                          작품에 없는 내용이에요. 단서를 모아 직접 추론해
                          보세요.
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

                  {unverifiedGrounded ? (
                    <p
                      className="text-[11px] px-1"
                      style={{ color: theme.subtext }}
                    >
                      근거 문장을 확인하지 못했어요. 원문에서 직접 찾아보세요.
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 pl-0.5">
                    {canShowEvidence && msg.evidenceQuote ? (
                      <button
                        type="button"
                        onClick={() =>
                          setEvidenceModalQuote(msg.evidenceQuote!)
                        }
                        className="min-h-[34px] rounded-full bg-white px-3.5 py-1 text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/2"
                        style={{
                          borderColor: theme.accent,
                          color: theme.accent,
                        }}
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>근거 보기</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setFullTextOpen(true)}
                        className="min-h-[34px] rounded-full bg-white px-3.5 py-1 text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/2"
                        style={{
                          borderColor: theme.accent,
                          color: theme.accent,
                        }}
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>작품에서 단서 찾기</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={Boolean(msg.reported)}
                      onClick={() =>
                        onReportMessage(msg.id, findPrecedingQuestion(idx))
                      }
                      className="min-h-[34px] px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:cursor-default"
                      style={{
                        color: msg.reported ? theme.accent : theme.subtext,
                      }}
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {msg.reported ? "신고 저장됨" : "작품과 달라요"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}

            {isLoading ? (
              <div className="flex justify-start animate-bubble-in">
                <div
                  className="rounded-[20px] rounded-tl-[4px] bg-white px-4 py-3 border shadow-[0_6px_16px_-10px_rgba(35,16,24,0.14)] inline-flex items-center gap-1.5"
                  style={{ borderColor: theme.border }}
                  aria-label={`${character.name}가 답장을 쓰고 있어요`}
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
            ) : null}

            {isNearLimit ? (
              <div
                className="rounded-[22px] bg-white p-4 border text-center space-y-2.5 max-w-lg mx-auto"
                style={{ borderColor: theme.accent }}
              >
                <p
                  className="text-xs sm:text-sm font-semibold"
                  style={{ color: theme.text }}
                >
                  {isLimitReached
                    ? `질문 ${MAX_QUESTIONS_PER_CHARACTER}회를 모두 사용했어요. 이제 대화 내용을 바탕으로 인물의 마음을 정리해 볼까요?`
                    : "이제 대화 내용을 바탕으로 인물의 마음을 정리해 볼까요?"}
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
                  onClick={() => handleHintClick(hint)}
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
              <label htmlFor="chat-question-input" className="sr-only">
                {character.name}에게 보낼 질문
              </label>
              <textarea
                ref={inputRef}
                id="chat-question-input"
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={!hasFullText || isLimitReached || isLoading}
                placeholder={
                  !hasFullText
                    ? "원문이 입력되면 질문할 수 있어요"
                    : isLimitReached
                    ? "질문 횟수를 모두 채웠어요"
                    : `${character.name}에게 질문을 적어 보세요`
                }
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

      {/* 원문 전체 보기 (단서 찾기) 바텀 시트 */}
      <FullTextSheet
        open={fullTextOpen}
        onClose={() => setFullTextOpen(false)}
        work={work}
        theme={theme}
        fullText={fullText}
      />

      {/* 마음 정리하기 스티커 시트 */}
      <StickerSheet
        open={stickerSheetOpen}
        onClose={() => setStickerSheetOpen(false)}
        work={work}
        character={character}
        theme={theme}
        onSave={(payload) => {
          onSaveStickerNote({
            ...payload,
            workId,
            characterId,
          });
          setStickerSavedBanner(true);
        }}
      />
    </div>
  );
};
