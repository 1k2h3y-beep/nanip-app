import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { findEvidenceInText, getDefaultWorkText } from "../data/texts";
import type { ReportItem, ThemeConfig, WorkDefinition } from "../types";
import { BottomSheet } from "./BottomSheet";

interface FullTextSheetProps {
  open: boolean;
  onClose: () => void;
  work: WorkDefinition;
  theme: ThemeConfig;
  fullText: string;
  initialQuery?: string;
}

export const FullTextSheet: React.FC<FullTextSheetProps> = ({
  open,
  onClose,
  work,
  theme,
  fullText,
  initialQuery = "",
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  React.useEffect(() => {
    if (open) {
      setSearchQuery(initialQuery);
    }
  }, [open, initialQuery]);

  const paragraphs = useMemo(() => {
    if (!fullText.trim()) return [];
    return fullText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [fullText]);

  const trimmedQuery = searchQuery.trim();

  const renderHighlightedParagraph = (text: string) => {
    if (!trimmedQuery) return text;
    const parts: React.ReactNode[] = [];
    let start = 0;
    const lowerText = text.toLowerCase();
    const lowerQuery = trimmedQuery.toLowerCase();

    while (start < text.length) {
      const idx = lowerText.indexOf(lowerQuery, start);
      if (idx === -1) {
        parts.push(text.slice(start));
        break;
      }
      if (idx > start) {
        parts.push(text.slice(start, idx));
      }
      parts.push(
        <mark
          key={idx}
          className="rounded px-1 py-0.5 font-semibold"
          style={{ backgroundColor: theme.light, color: theme.text }}
        >
          {text.slice(idx, idx + trimmedQuery.length)}
        </mark>
      );
      start = idx + trimmedQuery.length;
    }
    return parts;
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`「${work.title}」 원문 보기`}
      subtitle={`${work.author} · 작품에서 단서를 직접 찾아보세요`}
      theme={theme}
      wide
    >
      {fullText.trim().length === 0 ? (
        <div
          className="rounded-2xl p-5 text-center border"
          style={{ backgroundColor: theme.bg, borderColor: theme.border }}
        >
          <p className="text-sm font-medium" style={{ color: theme.text }}>
            작품 원문이 아직 입력되지 않았어요.
          </p>
          <p className="text-xs mt-1.5" style={{ color: theme.subtext }}>
            책장 화면의 교사 모드에서 [원문 직접 입력]으로 작품을 넣어 주세요.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="fulltext-search"
              className="block text-xs font-semibold mb-1.5"
              style={{ color: theme.subtext }}
            >
              원문 낱말 찾기
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: theme.subtext }}
                aria-hidden="true"
              />
              <input
                id="fulltext-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="예: 감자, 닭, 아버지, 도술"
                className="w-full min-h-[44px] rounded-full pl-10 pr-4 text-sm border outline-none transition-colors"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
            </div>
          </div>

          <div
            className="rounded-2xl p-4 sm:p-5 border space-y-3 text-[14.5px] leading-7"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            {paragraphs.map((para, idx) => (
              <p key={idx}>{renderHighlightedParagraph(para)}</p>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
};

interface EvidenceSheetProps {
  open: boolean;
  onClose: () => void;
  work: WorkDefinition;
  theme: ThemeConfig;
  fullText: string;
  evidenceQuote: string;
  onOpenFullText: () => void;
}

export const EvidenceSheet: React.FC<EvidenceSheetProps> = ({
  open,
  onClose,
  work,
  theme,
  fullText,
  evidenceQuote,
  onOpenFullText,
}) => {
  const match = useMemo(
    () => findEvidenceInText(fullText, evidenceQuote, 130),
    [fullText, evidenceQuote]
  );

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="작품 속 근거"
      subtitle={`「${work.title}」 원문에서 가져온 문장`}
      theme={theme}
    >
      {match ? (
        <div className="space-y-4">
          <div
            className="rounded-2xl p-4 border text-[15px] leading-7 whitespace-pre-wrap"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            {match.hasMoreBefore ? (
              <span style={{ color: theme.subtext }}>… </span>
            ) : null}
            <span style={{ color: theme.subtext }}>{match.before}</span>
            <mark
              className="rounded-md px-1.5 py-0.5 font-semibold"
              style={{
                backgroundColor: theme.light,
                color: theme.text,
                boxShadow: `inset 0 -2px 0 ${theme.accent}`,
              }}
            >
              {match.match}
            </mark>
            <span style={{ color: theme.subtext }}>{match.after}</span>
            {match.hasMoreAfter ? (
              <span style={{ color: theme.subtext }}> …</span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullText();
            }}
            className="w-full min-h-[44px] rounded-full text-sm font-semibold border transition-colors cursor-pointer"
            style={{
              backgroundColor: "#FFFFFF",
              borderColor: theme.accent,
              color: theme.accent,
            }}
          >
            원문 전체 보기
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="rounded-2xl p-4 border text-sm leading-relaxed"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <p className="font-medium">원문에서 정확한 위치와 일치를 찾지 못했어요.</p>
            {evidenceQuote ? (
              <p className="mt-2 text-xs" style={{ color: theme.subtext }}>
                제시된 문장: &ldquo;{evidenceQuote}&rdquo;
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullText();
            }}
            className="w-full min-h-[44px] rounded-full text-sm font-semibold text-white transition-opacity cursor-pointer"
            style={{ backgroundColor: theme.accent }}
          >
            원문에서 직접 찾아보기
          </button>
        </div>
      )}
    </BottomSheet>
  );
};

interface TextEditorSheetProps {
  open: boolean;
  onClose: () => void;
  work: WorkDefinition;
  theme: ThemeConfig;
  currentText: string;
  hasCustomOverride: boolean;
  onSaveText: (text: string) => void;
}

export const TextEditorSheet: React.FC<TextEditorSheetProps> = ({
  open,
  onClose,
  work,
  theme,
  currentText,
  hasCustomOverride,
  onSaveText,
}) => {
  const [draft, setDraft] = useState(currentText);

  React.useEffect(() => {
    if (open) {
      setDraft(currentText);
    }
  }, [open, currentText]);

  const defaultText = getDefaultWorkText(work.id);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`「${work.title}」 원문 직접 입력`}
      subtitle="교사용 · 붙여 넣은 원문은 이 기기(브라우저)에 저장됩니다"
      theme={theme}
      wide
    >
      <div className="space-y-4">
        <div>
          <label
            htmlFor="teacher-text-input"
            className="block text-sm font-semibold mb-1.5"
            style={{ color: theme.text }}
          >
            작품 원문
          </label>
          <textarea
            id="teacher-text-input"
            rows={10}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`「${work.title}」 원문 전체를 여기에 붙여 넣어 주세요.`}
            className="w-full rounded-2xl p-3.5 text-sm leading-relaxed border outline-none resize-y"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.text,
            }}
          />
          <p className="text-xs mt-1.5" style={{ color: theme.subtext }}>
            현재 글자 수: {draft.trim().length.toLocaleString("ko-KR")}자
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onSaveText(draft);
              onClose();
            }}
            className="w-full min-h-[46px] rounded-full text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: theme.accent }}
          >
            원문 저장하기
          </button>

          {hasCustomOverride ? (
            <button
              type="button"
              onClick={() => {
                onSaveText(defaultText);
                setDraft(defaultText);
                onClose();
              }}
              className="w-full min-h-[44px] rounded-full text-sm font-semibold border cursor-pointer"
              style={{
                backgroundColor: "#FFFFFF",
                borderColor: theme.border,
                color: theme.subtext,
              }}
            >
              직접 입력한 원문 지우기
            </button>
          ) : null}
        </div>
      </div>
    </BottomSheet>
  );
};

interface ReportsSheetProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  reports: ReportItem[];
}

export const ReportsSheet: React.FC<ReportsSheetProps> = ({
  open,
  onClose,
  theme,
  reports,
}) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="작품과 달라요 신고 목록"
      subtitle="학생들이 표시한 답변 목록 (교사 확인용)"
      theme={theme}
    >
      {reports.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: theme.subtext }}>
          아직 신고된 대화가 없어요.
        </p>
      ) : (
        <div className="space-y-3">
          {reports.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl p-3.5 border text-sm space-y-1.5"
              style={{
                backgroundColor: theme.bg,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <div
                className="flex items-center justify-between text-xs"
                style={{ color: theme.subtext }}
              >
                <span className="font-semibold">
                  「{item.workTitle}」 · {item.characterName}
                </span>
                <span>
                  {new Date(item.reportedAt).toLocaleString("ko-KR", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              {item.questionText ? (
                <p className="text-xs" style={{ color: theme.subtext }}>
                  질문: {item.questionText}
                </p>
              ) : null}
              <p className="leading-relaxed">답변: {item.answerText}</p>
            </div>
          ))}
        </div>
      )}
    </BottomSheet>
  );
};
