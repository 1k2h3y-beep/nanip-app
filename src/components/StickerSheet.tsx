import React, { useEffect, useState } from "react";
import type {
  CharacterDefinition,
  EmotionStickerId,
  EmotionStickerNote,
  ThemeConfig,
  WorkDefinition,
} from "../types";
import { BottomSheet } from "./BottomSheet";
import { EMOTION_STICKERS, EmotionStickerShape } from "./EmotionStickers";

interface StickerSheetProps {
  open: boolean;
  onClose: () => void;
  work: WorkDefinition;
  character: CharacterDefinition;
  theme: ThemeConfig;
  initialNote?: EmotionStickerNote | null;
  onSave: (payload: {
    id?: string;
    stickers: EmotionStickerId[];
    evidenceText: string;
    reasonText: string;
  }) => void;
}

export const StickerSheet: React.FC<StickerSheetProps> = ({
  open,
  onClose,
  work,
  character,
  theme,
  initialNote = null,
  onSave,
}) => {
  const [selectedStickers, setSelectedStickers] = useState<EmotionStickerId[]>(
    []
  );
  const [evidenceText, setEvidenceText] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [limitHint, setLimitHint] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedStickers(initialNote?.stickers ?? []);
      setEvidenceText(initialNote?.evidenceText ?? "");
      setReasonText(initialNote?.reasonText ?? "");
      setLimitHint(false);
    }
  }, [open, initialNote]);

  const toggleSticker = (id: EmotionStickerId) => {
    setSelectedStickers((prev) => {
      if (prev.includes(id)) {
        setLimitHint(false);
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        setLimitHint(true);
        return prev;
      }
      setLimitHint(false);
      return [...prev, id];
    });
  };

  const hasSelection = selectedStickers.length >= 1;
  const bothInputsEmpty =
    evidenceText.trim().length === 0 && reasonText.trim().length === 0;
  const canSave = hasSelection && !bothInputsEmpty;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      id: initialNote?.id,
      stickers: selectedStickers,
      evidenceText: evidenceText.trim(),
      reasonText: reasonText.trim(),
    });
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`${character.name}의 마음 정리하기`}
      subtitle={`「${work.title}」 · 감정 스티커를 1~3개 골라 보세요`}
      theme={theme}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 스티커 8개 그리드 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-xs font-bold"
              style={{ color: theme.text }}
            >
              마음 스티커 고르기
            </span>
            <span
              className="text-xs font-semibold tabular-nums"
              style={{ color: theme.accent }}
            >
              {selectedStickers.length} / 3
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {EMOTION_STICKERS.map((sticker) => {
              const selected = selectedStickers.includes(sticker.id);
              return (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => toggleSticker(sticker.id)}
                  aria-pressed={selected}
                  className="min-h-[72px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 border-2 transition-transform active:scale-[0.97] cursor-pointer"
                  style={{
                    backgroundColor: selected ? sticker.bg : "#FFFFFF",
                    borderColor: selected ? theme.accent : theme.border,
                    color: theme.text,
                  }}
                >
                  <EmotionStickerShape id={sticker.id} className="w-7 h-7" />
                  <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                    {sticker.label}
                  </span>
                </button>
              );
            })}
          </div>

          {limitHint ? (
            <p
              className="text-[11px] font-semibold mt-1.5"
              style={{ color: theme.accent }}
            >
              스티커는 최대 3개까지 고를 수 있어요.
            </p>
          ) : null}
        </div>

        {/* 스티커를 1개 이상 고르면 근거와 이유 입력칸 표시 */}
        {hasSelection ? (
          <div className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="sticker-evidence-input"
                className="block text-xs font-bold mb-1.5"
                style={{ color: theme.text }}
              >
                이 마음이 드러난 장면이나 말은?
              </label>
              <input
                id="sticker-evidence-input"
                type="text"
                value={evidenceText}
                onChange={(e) => setEvidenceText(e.target.value)}
                placeholder="작품 속 근거 문장이나 장면을 적어 보세요"
                className="w-full min-h-[44px] rounded-2xl px-3.5 py-2 text-sm border outline-none"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="sticker-reason-input"
                className="block text-xs font-bold mb-1.5"
                style={{ color: theme.text }}
              >
                왜 그렇게 생각했나요?
              </label>
              <textarea
                id="sticker-reason-input"
                rows={3}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="인물과 나눈 대화와 원문을 떠올리며 이유를 적어 보세요"
                className="w-full rounded-2xl p-3.5 text-sm leading-relaxed border outline-none resize-y"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
            </div>
          </div>
        ) : (
          <div
            className="rounded-2xl p-3.5 border text-xs text-center"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.subtext,
            }}
          >
            위에서 어울리는 감정 스티커를 고르면 근거와 이유를 적는 칸이 열려요.
          </div>
        )}

        <button
          type="submit"
          disabled={!canSave}
          className="w-full min-h-[46px] rounded-full text-sm font-semibold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
          style={{ backgroundColor: theme.accent }}
        >
          {initialNote ? "수정한 내용 저장하기" : "마음 스티커 저장하기"}
        </button>
      </form>
    </BottomSheet>
  );
};
