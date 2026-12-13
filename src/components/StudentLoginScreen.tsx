import React, { useState } from "react";
import { ArrowRight, GraduationCap, Lock, UserCheck } from "lucide-react";
import { HOME_THEME } from "../data/themes";
import type { ClassroomStudentRecord, StudentProfile } from "../types";
import {
  fetchTeacherAuthStatus,
  loginStudentAccount,
  loginTeacherPasscode,
  setupTeacherPasscode,
} from "../utils/storage";
import { BottomSheet } from "./BottomSheet";
import { HomeBackgroundDecor, MascotBubble } from "./Illustrations";

interface StudentLoginScreenProps {
  onStudentLoginSuccess: (payload: {
    token: string;
    student: StudentProfile;
    record: ClassroomStudentRecord;
  }) => void;
  onTeacherLoginSuccess: (token: string) => void;
}

export const StudentLoginScreen: React.FC<StudentLoginScreenProps> = ({
  onStudentLoginSuccess,
  onTeacherLoginSuccess,
}) => {
  const [grade] = useState<number>(2);
  const [classNumber, setClassNumber] = useState<number>(1);
  const [name, setName] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 교사 입장 시트 상태
  const [teacherSheetOpen, setTeacherSheetOpen] = useState(false);
  const [needsInitialTeacherSetup, setNeedsInitialTeacherSetup] =
    useState(false);
  const [teacherPasscode, setTeacherPasscode] = useState("");
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [isTeacherSubmitting, setIsTeacherSubmitting] = useState(false);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();

    if (!Number.isInteger(classNumber) || classNumber < 1 || classNumber > 7) {
      setErrorMessage("반을 1반~7반 중에서 선택해 주세요.");
      return;
    }
    if (!trimmedName) {
      setErrorMessage("이름을 입력해 주세요.");
      return;
    }
    if (password.length < 4) {
      setErrorMessage("비밀번호는 4자 이상으로 입력해 주세요.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await loginStudentAccount({
        grade,
        classNumber,
        name: trimmedName,
        password,
      });

      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }

      onStudentLoginSuccess({
        token: res.token,
        student: res.student,
        record: res.record,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenTeacherSheet = async () => {
    setTeacherPasscode("");
    setTeacherError(null);
    const status = await fetchTeacherAuthStatus();
    setNeedsInitialTeacherSetup(Boolean(status?.needsInitialSetup));
    setTeacherSheetOpen(true);
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTeacherSubmitting) return;

    const trimmed = teacherPasscode.trim();
    if (trimmed.length < 4) {
      setTeacherError("비밀번호는 4자 이상 입력해 주세요.");
      return;
    }

    setTeacherError(null);
    setIsTeacherSubmitting(true);

    try {
      const res = needsInitialTeacherSetup
        ? await setupTeacherPasscode(trimmed)
        : await loginTeacherPasscode(trimmed);

      if (!res.ok) {
        if ("needsInitialSetup" in res && res.needsInitialSetup) {
          setNeedsInitialTeacherSetup(true);
        }
        setTeacherError(res.error);
        return;
      }

      setTeacherSheetOpen(false);
      onTeacherLoginSuccess(res.token);
    } finally {
      setIsTeacherSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-dvh flex flex-col justify-center overflow-x-hidden py-6 px-5"
      style={{ backgroundColor: HOME_THEME.bg, color: HOME_THEME.text }}
    >
      <HomeBackgroundDecor />

      <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center gap-5">
        <header className="flex flex-col items-center text-center">
          <MascotBubble className="w-20 h-16 sm:w-22 sm:h-18" />
          <h1
            className="font-display font-bold text-[36px] sm:text-[42px] leading-none mt-1 tracking-[-0.03em]"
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
        </header>

        <main
          className="w-full rounded-[28px] bg-white/95 backdrop-blur-xs p-6 sm:p-7 border shadow-[0_18px_40px_-20px_rgba(35,16,24,0.22)]"
          style={{ borderColor: HOME_THEME.border }}
        >
          <div className="flex items-center gap-2 mb-4">
            <UserCheck
              className="w-4 h-4 shrink-0"
              style={{ color: HOME_THEME.accent }}
              aria-hidden="true"
            />
            <h2
              className="font-display font-bold text-lg"
              style={{ color: HOME_THEME.text }}
            >
              학생 입장하기
            </h2>
          </div>

          <form onSubmit={handleStudentSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="login-grade"
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: HOME_THEME.text }}
                >
                  학년
                </label>
                <div
                  id="login-grade"
                  aria-label="학년: 2학년"
                  className="w-full min-h-[44px] rounded-xl px-3.5 text-sm font-semibold border flex items-center"
                  style={{
                    backgroundColor: HOME_THEME.bg,
                    borderColor: HOME_THEME.border,
                    color: HOME_THEME.text,
                  }}
                >
                  2학년 (중2)
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-class"
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: HOME_THEME.text }}
                >
                  반
                </label>
                <select
                  id="login-class"
                  value={classNumber}
                  onChange={(e) => {
                    setClassNumber(Number(e.target.value));
                    if (errorMessage) setErrorMessage(null);
                  }}
                  className="w-full min-h-[44px] rounded-xl px-3 text-sm font-medium border outline-none"
                  style={{
                    backgroundColor: HOME_THEME.bg,
                    borderColor: HOME_THEME.border,
                    color: HOME_THEME.text,
                  }}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                    <option key={c} value={c}>
                      {c}반
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="login-name"
                className="block text-xs font-bold mb-1.5"
                style={{ color: HOME_THEME.text }}
              >
                이름
              </label>
              <input
                id="login-name"
                type="text"
                autoComplete="name"
                maxLength={20}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="이름을 적어 주세요"
                className="w-full min-h-[44px] rounded-xl px-3.5 text-sm border outline-none"
                style={{
                  backgroundColor: HOME_THEME.bg,
                  borderColor: HOME_THEME.border,
                  color: HOME_THEME.text,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold mb-1.5"
                style={{ color: HOME_THEME.text }}
              >
                비밀번호
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                maxLength={50}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="4자 이상 입력 (처음이면 자동 등록)"
                className="w-full min-h-[44px] rounded-xl px-3.5 text-sm border outline-none"
                style={{
                  backgroundColor: HOME_THEME.bg,
                  borderColor: HOME_THEME.border,
                  color: HOME_THEME.text,
                }}
              />
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="text-xs font-semibold px-3 py-2 rounded-xl text-center"
                style={{
                  backgroundColor: HOME_THEME.light,
                  color: HOME_THEME.accent,
                }}
              >
                {errorMessage}
              </p>
            ) : (
              <p
                className="text-[11px] leading-relaxed text-center pt-0.5"
                style={{ color: HOME_THEME.subtext }}
              >
                같은 학년·반·이름·비밀번호로 다시 들어오면 내 기록이 이어집니다.
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] rounded-full px-6 py-2.5 text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-[0_10px_22px_-10px_rgba(194,37,92,0.5)] cursor-pointer hover:opacity-95 disabled:opacity-55 transition-opacity"
              style={{ backgroundColor: HOME_THEME.accent }}
            >
              <span>{isSubmitting ? "확인 중..." : "입장하기"}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </form>
        </main>

        <button
          type="button"
          onClick={handleOpenTeacherSheet}
          className="min-h-[40px] rounded-full bg-white/85 px-4 py-1.5 border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-white shadow-2xs"
          style={{
            borderColor: HOME_THEME.border,
            color: HOME_THEME.subtext,
          }}
        >
          <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>선생님으로 입장하기</span>
        </button>
      </div>

      {/* 교사 입장 바텀 시트 */}
      <BottomSheet
        open={teacherSheetOpen}
        onClose={() => {
          setTeacherSheetOpen(false);
          setTeacherPasscode("");
          setTeacherError(null);
        }}
        title={
          needsInitialTeacherSetup
            ? "교사 비밀번호 처음 설정"
            : "교사 모드 입장"
        }
        subtitle={
          needsInitialTeacherSetup
            ? "처음 사용 시 교사용 비밀번호를 설정해 주세요"
            : "교사용 비밀번호를 입력해 주세요"
        }
        theme={HOME_THEME}
      >
        <form onSubmit={handleTeacherSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="entry-teacher-passcode"
              className="block text-xs font-bold mb-1.5"
              style={{ color: HOME_THEME.text }}
            >
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {needsInitialTeacherSetup
                    ? "새 교사 비밀번호 (4자 이상)"
                    : "교사 비밀번호"}
                </span>
              </span>
            </label>
            <input
              id="entry-teacher-passcode"
              type="password"
              autoComplete="off"
              autoFocus
              value={teacherPasscode}
              onChange={(e) => {
                setTeacherPasscode(e.target.value);
                if (teacherError) setTeacherError(null);
              }}
              placeholder="4자 이상 입력해 주세요"
              className="w-full min-h-[46px] rounded-full px-4 text-sm border outline-none"
              style={{
                backgroundColor: HOME_THEME.bg,
                borderColor: teacherError
                  ? HOME_THEME.accent
                  : HOME_THEME.border,
                color: HOME_THEME.text,
              }}
            />
            {teacherError ? (
              <p
                role="alert"
                className="text-xs font-semibold mt-2 px-1"
                style={{ color: HOME_THEME.accent }}
              >
                {teacherError}
              </p>
            ) : null}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTeacherSheetOpen(false);
                setTeacherPasscode("");
                setTeacherError(null);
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
              disabled={isTeacherSubmitting}
              className="flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white cursor-pointer disabled:opacity-55"
              style={{ backgroundColor: HOME_THEME.accent }}
            >
              {isTeacherSubmitting ? "확인 중..." : "입장하기"}
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
