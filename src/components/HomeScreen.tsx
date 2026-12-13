import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Lock,
  LogOut,
  MessageCircle,
  MessageCircleQuestion,
  UserCheck,
} from "lucide-react";
import { WORK_LIST, WORKS, getCharacterById } from "../data/characters";
import { HOME_THEME, getWorkTheme } from "../data/themes";
import type {
  CharacterId,
  ChatMessage,
  EmotionStickerNote,
  ReportItem,
  StudentProfile,
  TeacherQuestion,
  WorkId,
} from "../types";
import {
  fetchTeacherAuthStatus,
  loginTeacherPasscode,
  setupTeacherPasscode,
} from "../utils/storage";
import {
  CamelliaIllustration,
  HomeBackgroundDecor,
  HongGildongIllustration,
  MascotBubble,
} from "./Illustrations";
import { BottomSheet } from "./BottomSheet";
import {
  FullTextSheet,
  ReportsSheet,
  TextEditorSheet,
} from "./WorkTextSheets";

interface HomeScreenProps {
  studentProfile: StudentProfile | null;
  teacherMode: boolean;
  onTeacherLoginSuccess: (token: string) => void;
  onExitTeacherMode: () => void;
  onLogout: () => void;
  onEnterWork: (workId: WorkId) => void;
  onSelectCharacter: (workId: WorkId, characterId: CharacterId) => void;
  customTexts: Partial<Record<WorkId, string>>;
  getWorkText: (workId: WorkId) => string;
  onSaveCustomText: (workId: WorkId, text: string) => void;
  messages: ChatMessage[];
  reports: ReportItem[];
  stickers: EmotionStickerNote[];
  myTeacherQuestions: TeacherQuestion[];
  onOpenTeacherQuestion: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  studentProfile,
  teacherMode,
  onTeacherLoginSuccess,
  onExitTeacherMode,
  onLogout,
  onEnterWork,
  onSelectCharacter,
  customTexts,
  getWorkText,
  onSaveCustomText,
  messages,
  reports,
  stickers,
  myTeacherQuestions,
  onOpenTeacherQuestion,
}) => {
  const [viewingWorkId, setViewingWorkId] = useState<WorkId | null>(null);
  const [editingWorkId, setEditingWorkId] = useState<WorkId | null>(null);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [passwordSheetOpen, setPasswordSheetOpen] = useState(false);
  const [needsInitialTeacherSetup, setNeedsInitialTeacherSetup] =
    useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);

  const activeViewWork = viewingWorkId ? WORKS[viewingWorkId] : null;
  const activeEditWork = editingWorkId ? WORKS[editingWorkId] : null;

  const handleTeacherSwitchClick = async () => {
    if (teacherMode) {
      onExitTeacherMode();
      return;
    }
    setPasswordInput("");
    setPasswordError(null);
    const status = await fetchTeacherAuthStatus();
    setNeedsInitialTeacherSetup(Boolean(status?.needsInitialSetup));
    setPasswordSheetOpen(true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPasswordSubmitting) return;
    const trimmed = passwordInput.trim();
    if (trimmed.length < 4) {
      setPasswordError("비밀번호를 4자 이상 입력해 주세요.");
      return;
    }

    setPasswordError(null);
    setIsPasswordSubmitting(true);
    try {
      const res = needsInitialTeacherSetup
        ? await setupTeacherPasscode(trimmed)
        : await loginTeacherPasscode(trimmed);

      if (!res.ok) {
        if ("needsInitialSetup" in res && res.needsInitialSetup) {
          setNeedsInitialTeacherSetup(true);
        }
        setPasswordError(res.error);
        return;
      }

      setPasswordSheetOpen(false);
      setPasswordInput("");
      setPasswordError(null);
      onTeacherLoginSuccess(res.token);
    } finally {
      setIsPasswordSubmitting(false);
    }
  };

  const answeredCount = myTeacherQuestions.filter((q) => q.teacherReply).length;

  const latestChat = useMemo(() => {
    let latest: ChatMessage | null = null;
    for (const msg of messages) {
      if (WORKS[msg.workId].defaultLocked && !teacherMode) continue;
      if (
        !latest ||
        new Date(msg.createdAt).getTime() > new Date(latest.createdAt).getTime()
      ) {
        latest = msg;
      }
    }
    if (!latest) return null;
    const char = getCharacterById(latest.characterId);
    return char ? { msg: latest, char } : null;
  }, [messages, teacherMode]);

  return (
    <div
      className="relative flex-1 flex flex-col overflow-x-hidden"
      style={{ backgroundColor: HOME_THEME.bg, color: HOME_THEME.text }}
    >
      <HomeBackgroundDecor />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 py-4 sm:py-5 flex-1 flex flex-col justify-between gap-4">
        {/* 상단 접속 정보 + 교사 모드 스위치 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-xs px-3.5 py-1.5 border shadow-[0_4px_12px_-8px_rgba(35,16,24,0.14)] text-xs font-bold"
              style={{
                borderColor: HOME_THEME.border,
                color: HOME_THEME.text,
              }}
            >
              <UserCheck
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: HOME_THEME.accent }}
                aria-hidden="true"
              />
              <span>
                {studentProfile ? studentProfile.studentLabel : "선생님"}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="min-h-[32px] inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 border text-[11px] font-semibold cursor-pointer hover:bg-white transition-colors"
              style={{
                borderColor: HOME_THEME.border,
                color: HOME_THEME.subtext,
              }}
            >
              <LogOut className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>사용자 변경</span>
            </button>
          </div>

          <div
            className="inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-xs px-3.5 py-1.5 border shadow-[0_4px_12px_-8px_rgba(35,16,24,0.14)]"
            style={{ borderColor: HOME_THEME.border }}
          >
            <label
              htmlFor="teacher-mode-toggle"
              className="text-xs font-semibold cursor-pointer select-none"
              style={{ color: HOME_THEME.subtext }}
            >
              교사 모드
            </label>
            <button
              id="teacher-mode-toggle"
              type="button"
              role="switch"
              aria-checked={teacherMode}
              onClick={handleTeacherSwitchClick}
              className="relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: teacherMode ? HOME_THEME.accent : "#DFCFC7",
              }}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  teacherMode ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* 중앙 말풍선 캐릭터 + 깔끔한 제목 */}
        <header className="flex flex-col items-center text-center">
          <MascotBubble className="w-22 h-18 sm:w-24 sm:h-20" />

          <h1
            className="font-display font-bold text-[38px] sm:text-[44px] leading-none mt-1 tracking-[-0.03em]"
            style={{ color: HOME_THEME.text }}
          >
            난입
          </h1>

          <p
            className="mt-2 text-xs sm:text-sm font-medium"
            style={{ color: HOME_THEME.subtext }}
          >
            독자, 소설 속 주인공에게 말을 걸다
          </p>

          {latestChat ? (
            <button
              type="button"
              onClick={() =>
                onSelectCharacter(latestChat.msg.workId, latestChat.char.id)
              }
              className="mt-2.5 min-h-[34px] rounded-full bg-white/90 px-3.5 py-1 border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors hover:bg-white shadow-2xs"
              style={{
                borderColor: HOME_THEME.border,
                color: HOME_THEME.accent,
              }}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>최근 대화 이어하기: {latestChat.char.name}</span>
              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            </button>
          ) : null}
        </header>

        {/* 작품 카드 2열 (웹 한눈에 쏙 들어오는 균형 잡힌 크기) */}
        <main className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-stretch">
          {WORK_LIST.map((work) => {
            const workTheme = getWorkTheme(work.id);
            const isLocked = work.defaultLocked && !teacherMode;
            const workText = getWorkText(work.id);
            const hasText = workText.trim().length > 0;
            const stickerTotal = stickers
              .filter((s) => s.workId === work.id)
              .reduce((sum, s) => sum + s.stickers.length, 0);

            const cardBackground =
              work.id === "dongbaek"
                ? "linear-gradient(135deg, #FFF7F9 0%, #FFE4EE 100%)"
                : "linear-gradient(135deg, #F1FAF9 0%, #CEEBE5 100%)";

            return (
              <section
                key={work.id}
                aria-label={`${work.title} 작품 카드`}
                className="relative overflow-hidden rounded-[26px] p-5 sm:p-6 border ring-1 ring-inset ring-white/85 shadow-[0_12px_28px_-18px_rgba(35,16,24,0.2)] flex flex-col justify-between"
                style={{
                  background: cardBackground,
                  borderColor: workTheme.border,
                  color: workTheme.text,
                }}
              >
                <div className="relative z-10 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div
                      className="flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: workTheme.accent }}
                    >
                      <span>{work.semesterLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{work.author}</span>
                    </div>

                    <h2
                      className="font-display font-bold text-[26px] sm:text-[30px] leading-tight mt-1 tracking-tight"
                      style={{ color: workTheme.text }}
                    >
                      「{work.title}」
                    </h2>

                    <p
                      className="text-xs sm:text-[13px] font-medium mt-1.5 leading-snug"
                      style={{ color: workTheme.subtext }}
                    >
                      {work.charactersSummary}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">
                        스티커 {stickerTotal}개
                      </span>
                    </p>

                    {!hasText ? (
                      <p
                        className="text-[11px] font-semibold mt-1"
                        style={{ color: workTheme.accent }}
                      >
                        원문 입력이 필요해요
                      </p>
                    ) : null}

                    <div className="mt-4">
                      {isLocked ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-[42px] rounded-full bg-white/85 px-5 py-2 text-xs sm:text-sm font-semibold border inline-flex items-center gap-1.5 cursor-not-allowed whitespace-nowrap"
                          style={{
                            borderColor: workTheme.border,
                            color: workTheme.subtext,
                          }}
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>2학기에 열려요</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEnterWork(work.id)}
                          className="min-h-[42px] rounded-full px-6 py-2 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(35,16,24,0.3)] transition-transform active:scale-[0.97] hover:opacity-95 cursor-pointer whitespace-nowrap"
                          style={{ backgroundColor: workTheme.accent }}
                        >
                          <span>대화 시작하기</span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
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
                </div>

                {teacherMode ? (
                  <div
                    className="relative z-10 mt-4 pt-3 border-t flex gap-2"
                    style={{ borderColor: workTheme.border }}
                  >
                    <button
                      type="button"
                      onClick={() => setViewingWorkId(work.id)}
                      className="min-h-[38px] flex-1 rounded-full bg-white/92 px-3 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap hover:bg-white"
                      style={{
                        borderColor: workTheme.border,
                        color: workTheme.text,
                      }}
                    >
                      원문 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingWorkId(work.id)}
                      className="min-h-[38px] flex-1 rounded-full bg-white/92 px-3 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap hover:bg-white"
                      style={{
                        borderColor: workTheme.accent,
                        color: workTheme.accent,
                      }}
                    >
                      원문 직접 입력
                    </button>
                  </div>
                ) : null}
              </section>
            );
          })}
        </main>

        {/* 하단 선생님 질문 줄 + 안내 문구 */}
        <div className="space-y-3">
          <div className="max-w-xl w-full mx-auto space-y-2">
            <button
              type="button"
              onClick={onOpenTeacherQuestion}
              className="w-full min-h-[50px] rounded-full bg-white/95 px-5 py-2.5 border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-white shadow-[0_6px_18px_-14px_rgba(35,16,24,0.18)]"
              style={{
                borderColor: HOME_THEME.border,
                color: HOME_THEME.text,
              }}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <MessageCircleQuestion
                  className="w-4 h-4 shrink-0"
                  style={{ color: HOME_THEME.accent }}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold truncate">
                  수업 중 궁금한 점, 선생님께 질문하기
                </span>
                <span
                  className="hidden sm:inline text-xs truncate"
                  style={{ color: HOME_THEME.subtext }}
                >
                  {answeredCount > 0
                    ? `· 답변 ${answeredCount}건 도착`
                    : myTeacherQuestions.length > 0
                    ? `· 질문 ${myTeacherQuestions.length}건`
                    : ""}
                </span>
              </span>
              <ArrowRight
                className="w-4 h-4 shrink-0"
                style={{ color: HOME_THEME.accent }}
                aria-hidden="true"
              />
            </button>

            {teacherMode && reports.length > 0 ? (
              <button
                type="button"
                onClick={() => setReportsOpen(true)}
                className="w-full min-h-[40px] rounded-full bg-white px-4 py-1.5 text-xs font-semibold border cursor-pointer hover:bg-white/90"
                style={{
                  borderColor: HOME_THEME.border,
                  color: HOME_THEME.text,
                }}
              >
                신고된 대화 확인 ({reports.length}건)
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* 원문 보기 바텀 시트 */}
      {activeViewWork ? (
        <FullTextSheet
          open={Boolean(activeViewWork)}
          onClose={() => setViewingWorkId(null)}
          work={activeViewWork}
          theme={getWorkTheme(activeViewWork.id)}
          fullText={getWorkText(activeViewWork.id)}
        />
      ) : null}

      {/* 원문 직접 입력 바텀 시트 */}
      {activeEditWork ? (
        <TextEditorSheet
          open={Boolean(activeEditWork)}
          onClose={() => setEditingWorkId(null)}
          work={activeEditWork}
          theme={getWorkTheme(activeEditWork.id)}
          currentText={getWorkText(activeEditWork.id)}
          hasCustomOverride={Boolean(customTexts[activeEditWork.id]?.trim())}
          onSaveText={(text) => onSaveCustomText(activeEditWork.id, text)}
        />
      ) : null}

      {/* 신고 기록 보기 바텀 시트 */}
      <ReportsSheet
        open={reportsOpen}
        onClose={() => setReportsOpen(false)}
        theme={HOME_THEME}
        reports={reports}
      />

      {/* 교사 모드 비밀번호 입력 바텀 시트 */}
      <BottomSheet
        open={passwordSheetOpen}
        onClose={() => {
          setPasswordSheetOpen(false);
          setPasswordInput("");
          setPasswordError(null);
        }}
        title={
          needsInitialTeacherSetup ? "교사 비밀번호 처음 설정" : "교사 모드 열기"
        }
        subtitle={
          needsInitialTeacherSetup
            ? "처음 사용 시 교사용 비밀번호를 설정해 주세요"
            : "교사 모드 비밀번호를 입력해 주세요"
        }
        theme={HOME_THEME}
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="teacher-password-input"
              className="block text-sm font-semibold mb-1.5"
              style={{ color: HOME_THEME.text }}
            >
              {needsInitialTeacherSetup
                ? "새 교사 비밀번호 (4자 이상)"
                : "교사 모드 비밀번호"}
            </label>
            <input
              id="teacher-password-input"
              type="password"
              autoComplete="off"
              autoFocus
              value={passwordInput}
              onChange={(e) => {
                setPasswordInput(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              placeholder="비밀번호를 4자 이상 입력해 주세요"
              className="w-full min-h-[46px] rounded-full px-4 text-sm border outline-none"
              style={{
                backgroundColor: HOME_THEME.bg,
                borderColor: passwordError
                  ? HOME_THEME.accent
                  : HOME_THEME.border,
                color: HOME_THEME.text,
              }}
            />
            {passwordError ? (
              <p
                role="alert"
                className="text-xs font-semibold mt-2 px-1"
                style={{ color: HOME_THEME.accent }}
              >
                {passwordError}
              </p>
            ) : null}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPasswordSheetOpen(false);
                setPasswordInput("");
                setPasswordError(null);
              }}
              className="flex-1 min-h-[44px] rounded-full text-sm font-semibold border cursor-pointer"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: HOME_THEME.border,
                color: HOME_THEME.subtext,
              }}
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isPasswordSubmitting}
              className="flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white cursor-pointer disabled:opacity-55"
              style={{ backgroundColor: HOME_THEME.accent }}
            >
              {isPasswordSubmitting ? "확인 중..." : "확인"}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
