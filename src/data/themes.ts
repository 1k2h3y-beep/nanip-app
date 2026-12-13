import type { ThemeConfig, WorkId } from "../types";

export const HOME_THEME: ThemeConfig = {
  id: "home",
  bg: "#FFF6F1",
  text: "#3B2A33",
  subtext: "#6B5560",
  accent: "#C2255C",
  light: "#FFD9E4",
  border: "#F3D9CF",
  cardBg: "#FFFFFF",
};

export const WORK_THEMES: Record<WorkId, ThemeConfig> = {
  dongbaek: {
    id: "dongbaek",
    bg: "#FFF1F4",
    text: "#3B1F2B",
    subtext: "#7A4A5B",
    accent: "#C2255C",
    light: "#FFD9E4",
    border: "#F3C4D3",
    cardBg: "#FFD6E2",
    topDecor: "scallop",
  },
  honggildong: {
    id: "honggildong",
    bg: "#EAF5F3",
    text: "#0E2B36",
    subtext: "#3A606D",
    accent: "#0F5E78",
    light: "#C6E5DF",
    border: "#A8D2CB",
    cardBg: "#CBE7E2",
    topDecor: "wave",
  },
};

export function getWorkTheme(workId: WorkId): ThemeConfig {
  return WORK_THEMES[workId];
}
