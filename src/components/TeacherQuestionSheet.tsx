import React, { useState } from "react";
import { CheckCircle2, Clock, Send } from "lucide-react";
import type {
  TeacherQuestion,
  TeacherQuestionTopic,
  ThemeConfig,
} from "../types";
import { BottomSheet } from "./BottomSheet";

interface TeacherQuestionSheetProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  defaultTopic?: TeacherQuestionTopic;
  myQuestions: TeacherQuestion[];
  onSubmitQuestion: (
    topic: TeacherQuestionTopic,
    questionText: string
  ) => Promise<boolean>;
}

const TOPIC_OPTIONS: Array<{ id: TeacherQuestionTopic; label: string }> = [
  { id: "general", label: "수업 전반" },
  { id: "dongbaek", label: "「동백꽃」" },
  { id: "honggildong", label: "「홍길동전」" },
];

export const TeacherQuestionSheet: React.FC<TeacherQuestionSheetProps> = ({
  open,
  onClose,
  theme,
  defaultTopic = "general",
  myQuestions,
  onSubmitQuestion,
}) => {
  const [topic, setTopic] = useState<TeacherQuestionTopic>(defaultTopic);
  const [questionText, setQuestionText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTopic(defaultTopic);
      setStatusNote(null);
    }
  }, [open, defaultTopic]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionText.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setStatusNote(null);
    try {
      const ok = await onSubmitQuestion(topic, trimmed);
      if (ok) {
        setQuestionText("");
        setStatusNote("선생님께 질문이 바로 전달되었어요!");
      } else {
        setStatusNote("지금은 전송에 실패했어요. 잠시 뒤 다시 눌러 주세요.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="선생님께 질문하기"
      subtitle="수업이나 작품에서 궁금한 점을 선생님께 바로 보내 보세요"
      theme={theme}
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <span
              className="block text-xs font-bold mb-1.5"
              style={{ color: theme.text }}
            >
              질문 주제
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_OPTIONS.map((opt) => {
                const selected = topic === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTopic(opt.id)}
                    className="min-h-[38px] rounded-full px-3.5 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                    style={
                      selected
                        ? {
                            backgroundColor: theme.accent,
                            borderColor: theme.accent,
                            color: "#FFFFFF",
                          }
                        : {
                            backgroundColor: theme.bg,
                            borderColor: theme.border,
                            color: theme.text,
                          }
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="student-to-teacher-question"
              className="block text-xs font-bold mb-1.5"
              style={{ color: theme.text }}
            >
              선생님께 물어보고 싶은 내용
            </label>
            <textarea
              id="student-to-teacher-question"
              rows={3}
              value={questionText}
              onChange={(e) => {
                setQuestionText(e.target.value);
                if (statusNote) setStatusNote(null);
              }}
              placeholder="예: 점순이가 감자를 준 행동은 감상문에 어떻게 정리하면 좋을까요?"
              className="w-full rounded-2xl p-3.5 text-sm leading-relaxed border outline-none resize-y"
              style={{
                backgroundColor: theme.bg,
                borderColor: theme.border,
                color: theme.text,
              }}
            />
          </div>

          {statusNote ? (
            <p
              role="status"
              className="rounded-xl px-3 py-2 text-xs font-semibold text-center"
              style={{ backgroundColor: theme.light, color: theme.text }}
            >
              {statusNote}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || questionText.trim().length === 0}
            className="w-full min-h-[46px] rounded-full px-5 py-2.5 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
            style={{ backgroundColor: theme.accent }}
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? "보내는 중..." : "선생님께 질문 보내기"}</span>
          </button>
        </form>

        {/* 내가 보낸 질문과 선생님 답변 */}
        <section
          aria-label="내가 선생님께 보낸 질문"
          className="pt-3 border-t space-y-2.5"
          style={{ borderColor: theme.border }}
        >
          <h3 className="text-xs font-bold" style={{ color: theme.text }}>
            내가 보낸 질문 ({myQuestions.length})
          </h3>

          {myQuestions.length === 0 ? (
            <p className="text-xs leading-relaxed" style={{ color: theme.subtext }}>
              아직 선생님께 보낸 질문이 없어요. 궁금한 점이 생기면 언제든 편하게 물어보세요.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {myQuestions.map((q) => {
                const topicLabel =
                  TOPIC_OPTIONS.find((t) => t.id === q.topic)?.label ??
                  "수업 전반";
                const isAnswered = q.status === "answered";

                return (
                  <li
                    key={q.id}
                    className="rounded-2xl p-3.5 border space-y-2"
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: theme.border,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className="font-bold"
                        style={{ color: theme.accent }}
                      >
                        {topicLabel}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{
                          color: isAnswered ? theme.accent : theme.subtext,
                        }}
                      >
                        {isAnswered ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isAnswered ? "선생님 확인됨" : "답변 기다리는 중"}
                        </span>
                      </span>
                    </div>

                    <p
                      className="text-xs font-semibold leading-relaxed"
                      style={{ color: theme.text }}
                    >
                      {q.questionText}
                    </p>

                    {q.teacherReply ? (
                      <div
                        className="rounded-xl bg-white p-2.5 border text-xs leading-relaxed"
                        style={{ borderColor: theme.border, color: theme.text }}
                      >
                        <span
                          className="font-bold mr-1"
                          style={{ color: theme.accent }}
                        >
                          선생님:
                        </span>
                        {q.teacherReply}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </BottomSheet>
  );
};
