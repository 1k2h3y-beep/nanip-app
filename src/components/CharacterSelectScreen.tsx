import React from "react";
import {
  ArrowLeft,
  Lightbulb,
  MessageCircle,
  Users,
} from "lucide-react";
import { WORKS, getCharactersByWork } from "../data/characters";
import { getWorkTheme } from "../data/themes";
import type {
  CharacterId,
  ChatMessage,
  ComparisonEntry,
  WorkId,
} from "../types";
import { countStudentQuestions } from "../utils/storage";
import { CharacterAvatar, ThemeTopBand } from "./Illustrations";

interface CharacterSelectScreenProps {
  workId: WorkId;
  messages: ChatMessage[];
  comparisons: ComparisonEntry[];
  onBackHome: () => void;
  onSelectCharacter: (characterId: CharacterId) => void;
  onStartCompare: (characterIds: CharacterId[]) => void;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  workId,
  messages,
  comparisons,
  onBackHome,
  onSelectCharacter,
  onStartCompare,
}) => {
  const work = WORKS[workId];
  const theme = getWorkTheme(workId);
  const characters = getCharactersByWork(workId);

  const isThreeCharacters = characters.length >= 3;
  const groupButtonLabel = isThreeCharacters
    ? "세 인물에게 같이 물어보기"
    : "두 인물에게 같이 물어보기";

  return (
    <div
      className="flex-1 flex flex-col overflow-x-hidden"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <ThemeTopBand theme={theme} />

      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-4 sm:py-5 flex-1 flex flex-col justify-between gap-5">
        {/* 상단 네비게이션 */}
        <header>
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] -ml-2 px-3 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:bg-black/5 cursor-pointer"
            style={{ color: theme.text }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>책장</span>
          </button>

          <div className="mt-1 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5">
            <h1
              className="font-display font-bold text-[28px] sm:text-[34px] leading-tight"
              style={{ color: theme.text }}
            >
              「{work.title}」
            </h1>
            <p
              className="text-xs sm:text-sm font-medium"
              style={{ color: theme.subtext }}
            >
              대화할 인물을 골라 보세요
            </p>
          </div>
        </header>

        {/* 인물 카드 목록 */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            isThreeCharacters ? "md:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          {characters.map((character) => {
            const askedCount = countStudentQuestions(
              messages,
              workId,
              character.id,
              comparisons
            );

            return (
              <div
                key={character.id}
                className="rounded-[24px] bg-white/95 p-5 border flex md:flex-col items-center md:items-stretch justify-between gap-4 shadow-[0_8px_22px_-14px_rgba(35,16,24,0.16)] transition-all"
                style={{ borderColor: theme.border }}
              >
                <div className="flex md:flex-col items-center md:items-start gap-3.5 md:gap-3 min-w-0 flex-1">
                  <div className="flex items-center justify-between w-auto md:w-full gap-2">
                    <CharacterAvatar
                      characterId={character.id}
                      avatarChar={character.avatarChar}
                      name={character.name}
                      lightBg={theme.light}
                      textColor={theme.text}
                      sizeClass="w-13 h-13 md:w-15 md:h-15"
                    />
                    {askedCount > 0 ? (
                      <span
                        className="hidden md:inline text-xs font-semibold tabular-nums"
                        style={{ color: theme.accent }}
                      >
                        대화 {askedCount}회
                      </span>
                    ) : null}
                  </div>

                  <div className="min-w-0 w-full">
                    <div className="flex items-center gap-2">
                      <h2
                        className="font-display font-bold text-lg sm:text-xl truncate"
                        style={{ color: theme.text }}
                      >
                        {character.name}
                      </h2>
                      {askedCount > 0 ? (
                        <span
                          className="md:hidden text-[11px] font-semibold tabular-nums shrink-0"
                          style={{ color: theme.accent }}
                        >
                          · {askedCount}회
                        </span>
                      ) : null}
                    </div>
                    <p
                      className="text-xs sm:text-[13px] mt-0.5 leading-snug font-medium"
                      style={{ color: theme.accent }}
                    >
                      {character.shortIntro}
                    </p>
                    <p
                      className="text-xs mt-2 leading-relaxed line-clamp-2"
                      style={{ color: theme.subtext }}
                    >
                      “{character.greetingLine}”
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCharacter(character.id)}
                  className="min-h-[42px] md:w-full rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 shrink-0 transition-transform active:scale-[0.98] hover:opacity-95 cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: theme.accent }}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>말 걸기</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* 질문 힌트 + 다 함께 물어보기 */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <aside
              className="md:col-span-7 rounded-[20px] p-4 border bg-white/88 shadow-[0_6px_18px_-14px_rgba(35,16,24,0.12)]"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Lightbulb
                  className="w-4 h-4 shrink-0"
                  style={{ color: theme.accent }}
                  aria-hidden="true"
                />
                <span
                  className="text-xs font-bold"
                  style={{ color: theme.accent }}
                >
                  질문 힌트
                </span>
              </div>
              <p
                className="text-xs sm:text-[13px] leading-relaxed"
                style={{ color: theme.text }}
              >
                {work.questionHint}
              </p>
            </aside>

            <div className="md:col-span-5">
              <button
                type="button"
                onClick={() => onStartCompare(characters.map((c) => c.id))}
                className="w-full min-h-[46px] rounded-full px-5 py-2.5 text-sm font-semibold border bg-white inline-flex items-center justify-center gap-2 shadow-xs transition-colors hover:bg-white/85 cursor-pointer"
                style={{
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{groupButtonLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
