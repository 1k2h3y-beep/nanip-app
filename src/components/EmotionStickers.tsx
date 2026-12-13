import React from "react";
import type { EmotionStickerId } from "../types";

export interface EmotionStickerDef {
  id: EmotionStickerId;
  label: string;
  bg: string;
  stroke: string;
}

export const EMOTION_STICKERS: EmotionStickerDef[] = [
  {
    id: "seounham",
    label: "서운함",
    bg: "#E6EEF8",
    stroke: "#42638E",
  },
  {
    id: "bukkeureoum",
    label: "부끄러움",
    bg: "#FFE3EC",
    stroke: "#C2255C",
  },
  {
    id: "hwanam",
    label: "화남",
    bg: "#FFE4DF",
    stroke: "#C93B2B",
  },
  {
    id: "eogulham",
    label: "억울함",
    bg: "#EFE7FA",
    stroke: "#6B43A8",
  },
  {
    id: "geurium",
    label: "그리움",
    bg: "#FFF3D6",
    stroke: "#B87A14",
  },
  {
    id: "duryeoum",
    label: "두려움",
    bg: "#E4EDF2",
    stroke: "#37566B",
  },
  {
    id: "oeroum",
    label: "외로움",
    bg: "#E3F2EF",
    stroke: "#1B6B68",
  },
  {
    id: "ppudeutham",
    label: "뿌듯함",
    bg: "#E6F5E3",
    stroke: "#2E7D32",
  },
];

export const EMOTION_STICKER_MAP: Record<EmotionStickerId, EmotionStickerDef> =
  EMOTION_STICKERS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<EmotionStickerId, EmotionStickerDef>
  );

export const EmotionStickerShape: React.FC<{
  id: EmotionStickerId;
  className?: string;
}> = ({ id, className = "w-8 h-8" }) => {
  const def = EMOTION_STICKER_MAP[id];
  const s = def.stroke;

  switch (id) {
    case "seounham":
      // 구름 + 작은 물방울
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M10 21H26C28.8 21 31 18.8 31 16C31 13.4 29 11.3 26.5 11.1C25.5 7.6 22.3 5 18.5 5C14.1 5 10.5 8.4 10.2 12.7C7.8 13.2 6 15.3 6 17.8C6 19.6 7.8 21 10 21Z"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 24.5C18 24.5 15.5 27.6 15.5 29.3C15.5 30.7 16.6 31.8 18 31.8C19.4 31.8 20.5 30.7 20.5 29.3C20.5 27.6 18 24.5 18 24.5Z"
            fill={s}
          />
        </svg>
      );
    case "bukkeureoum":
      // 둥근 하트 모양
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M18 30C18 30 6 22.2 6 13.5C6 9.5 9.1 6.5 12.8 6.5C15.2 6.5 17 7.8 18 9.6C19 7.8 20.8 6.5 23.2 6.5C26.9 6.5 30 9.5 30 13.5C30 22.2 18 30 18 30Z"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="16" r="2" fill={s} opacity="0.45" />
          <circle cx="23" cy="16" r="2" fill={s} opacity="0.45" />
        </svg>
      );
    case "hwanam":
      // 뾰족한 8각 불꽃 도형
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M18 3L21.8 10.6L30 7.6L26.5 15.3L33 20.5L24.8 22.4L25.5 30.8L18 26.2L10.5 30.8L11.2 22.4L3 20.5L9.5 15.3L6 7.6L14.2 10.6L18 3Z"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "eogulham":
      // 기울어진 마름모 방패 도형
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect
            x="8"
            y="8"
            width="20"
            height="20"
            rx="6"
            transform="rotate(15 18 18)"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2.2"
          />
          <path
            d="M13 19.5C15 17.5 21 17.5 23 19.5"
            stroke={s}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "geurium":
      // 초승달과 작은 별
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M23.5 25.5C18.2 25.5 14 21.3 14 16C14 12.1 16.3 8.8 19.6 7.3C18.5 7 17.3 6.8 16 6.8C10.4 6.8 5.8 11.4 5.8 17C5.8 22.6 10.4 27.2 16 27.2C19.6 27.2 22.8 25.3 24.5 22.5C24.2 23.6 23.9 24.6 23.5 25.5Z"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M26 8L27.1 11.2L30.3 12.3L27.1 13.4L26 16.6L24.9 13.4L21.7 12.3L24.9 11.2L26 8Z"
            fill={s}
          />
        </svg>
      );
    case "duryeoum":
      // 흔들리는 물결 방울 도형
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M18 5C18 5 8 15.5 8 22C8 27.5 12.5 31 18 31C23.5 31 28 27.5 28 22C28 15.5 18 5 18 5Z"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M13 22C14.5 20.5 16.2 20.5 17.8 22C19.4 23.5 21.1 23.5 23 22"
            stroke={s}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "oeroum":
      // 넓은 점선 고리 안의 작은 점 하나
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r="12"
            fill="#FFFFFF"
            stroke={s}
            strokeWidth="2"
            strokeDasharray="3.5 3"
          />
          <circle cx="18" cy="18" r="4" fill={s} />
        </svg>
      );
    case "ppudeutham":
      // 6잎 꽃 모양
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle cx="18" cy="9.5" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="25.5" cy="13.8" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="25.5" cy="22.2" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="18" cy="26.5" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="10.5" cy="22.2" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="10.5" cy="13.8" r="4.5" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          <circle cx="18" cy="18" r="4.8" fill={s} />
        </svg>
      );
  }
};
