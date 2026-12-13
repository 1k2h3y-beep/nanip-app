import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { ThemeConfig } from "../types";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  theme: ThemeConfig;
  wide?: boolean;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  theme,
  wide = false,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/40 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          wide ? "sm:max-w-2xl" : "sm:max-w-xl"
        } max-h-[88dvh] sm:max-h-[84dvh] rounded-t-[28px] sm:rounded-[28px] bg-white flex flex-col shadow-[0_-16px_45px_-12px_rgba(30,15,25,0.28)] sm:shadow-[0_24px_60px_-16px_rgba(30,15,25,0.28)] border-t sm:border overflow-hidden`}
        style={{ borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모바일 전용 상단 핸들 */}
        <div className="pt-3 pb-1 flex justify-center shrink-0 sm:hidden">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: theme.border }}
            aria-hidden="true"
          />
        </div>

        {/* 헤더 */}
        <div
          className="px-5 sm:px-6 pb-3.5 pt-2 sm:pt-5 flex items-start justify-between gap-3 border-b shrink-0"
          style={{ borderColor: theme.border }}
        >
          <div className="min-w-0">
            <h2
              id="sheet-title"
              className="font-display font-bold text-xl leading-tight"
              style={{ color: theme.text }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p
                className="text-xs mt-1 leading-snug"
                style={{ color: theme.subtext }}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 cursor-pointer shrink-0"
            style={{ color: theme.text }}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 내용 */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 sm:py-5">
          {children}
        </div>
      </div>
    </div>
  );
};
