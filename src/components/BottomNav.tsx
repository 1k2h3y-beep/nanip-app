import React from "react";
import {
  BarChart3,
  BookOpen,
  LogOut,
  MessageCircleQuestion,
  NotebookPen,
} from "lucide-react";
import type { BottomTab, ThemeConfig } from "../types";

interface BottomNavProps {
  activeTab: BottomTab;
  teacherMode: boolean;
  theme: ThemeConfig;
  onSelectTab: (tab: BottomTab) => void;
}

interface DesktopTopBarProps {
  activeTab: BottomTab;
  teacherMode: boolean;
  showQuestionButton?: boolean;
  userLabel?: string;
  theme: ThemeConfig;
  onSelectTab: (tab: BottomTab) => void;
  onOpenTeacherQuestion: () => void;
  onLogout?: () => void;
}

export const DesktopTopBar: React.FC<DesktopTopBarProps> = ({
  activeTab,
  teacherMode,
  showQuestionButton = true,
  userLabel,
  theme,
  onSelectTab,
  onOpenTeacherQuestion,
  onLogout,
}) => {
  const studentTabs: Array<{ id: BottomTab; label: string }> = [
    { id: "bookshelf", label: "책장" },
    { id: "journal", label: "내 감상 기록" },
  ];

  return (
    <header
      className="hidden md:block shrink-0 sticky top-0 z-30 border-b backdrop-blur-md bg-white/88"
      style={{ borderColor: theme.border }}
    >
      <div className="max-w-5xl mx-auto px-6 h-15 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* 좌측 영역: 브랜드 + 현재 접속자 */}
        <div className="justify-self-start flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab("bookshelf")}
            className="font-display font-bold text-2xl tracking-[-0.03em] whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4"
            style={{ color: theme.text }}
          >
            난입
          </button>

          {userLabel ? (
            <>
              <span
                aria-hidden="true"
                className="h-3.5 w-px shrink-0"
                style={{ backgroundColor: theme.border }}
              />
              <span
                className="text-xs font-semibold truncate"
                style={{ color: theme.subtext }}
              >
                {userLabel}
              </span>
            </>
          ) : null}
        </div>

        {/* 중앙 영역: 학생용 메뉴와 교사용 메뉴가 대칭·분리된 네비게이션 */}
        <nav
          aria-label="주 메뉴"
          className="justify-self-center inline-flex items-center p-1 rounded-full border bg-white/95 shadow-[0_4px_14px_-10px_rgba(35,16,24,0.16)]"
          style={{ borderColor: theme.border }}
        >
          {/* 학생용 메뉴 (책장 · 내 감상 기록) */}
          <div className="inline-flex items-center gap-1" role="group" aria-label="학생 메뉴">
            {studentTabs.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className="min-w-[104px] min-h-[34px] rounded-full px-3.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={
                    isActive
                      ? {
                          backgroundColor: theme.accent,
                          color: "#FFFFFF",
                          fontWeight: 700,
                        }
                      : {
                          color: theme.subtext,
                          fontWeight: 600,
                        }
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* 교사용 메뉴 분리 영역 */}
          {teacherMode ? (
            <>
              <span
                aria-hidden="true"
                className="mx-1.5 h-4 w-px shrink-0"
                style={{ backgroundColor: theme.border }}
              />
              <div role="group" aria-label="교사 메뉴">
                <button
                  type="button"
                  onClick={() => onSelectTab("teacher")}
                  aria-current={activeTab === "teacher" ? "page" : undefined}
                  className="min-w-[112px] min-h-[34px] rounded-full px-3.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={
                    activeTab === "teacher"
                      ? {
                          backgroundColor: theme.text,
                          color: "#FFFFFF",
                          fontWeight: 700,
                        }
                      : {
                          backgroundColor: theme.bg,
                          color: theme.text,
                          fontWeight: 600,
                        }
                  }
                >
                  <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>교사 모아보기</span>
                </button>
              </div>
            </>
          ) : null}
        </nav>

        {/* 우측 영역: 학생 질문 또는 교사 나가기 (좌우 대칭 균형) */}
        <div className="justify-self-end flex items-center shrink-0">
          {showQuestionButton ? (
            <button
              type="button"
              onClick={onOpenTeacherQuestion}
              className="min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_16px_-8px_rgba(35,16,24,0.35)] transition-opacity hover:opacity-92 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ backgroundColor: theme.accent }}
            >
              <MessageCircleQuestion className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>선생님께 질문</span>
            </button>
          ) : onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[38px] rounded-full bg-white px-4 py-1.5 text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-black/[0.02]"
              style={{
                borderColor: theme.border,
                color: theme.subtext,
              }}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>사용자 변경</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  teacherMode,
  theme,
  onSelectTab,
}) => {
  const tabs: Array<{
    id: BottomTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    isTeacher?: boolean;
  }> = [
    {
      id: "bookshelf",
      label: "책장",
      icon: <BookOpen className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
      visible: true,
    },
    {
      id: "journal",
      label: "내 감상 기록",
      icon: <NotebookPen className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
      visible: true,
    },
    {
      id: "teacher",
      label: "교사 모아보기",
      icon: <BarChart3 className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />,
      visible: teacherMode,
      isTeacher: true,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.visible);

  return (
    <nav
      aria-label="하단 메뉴"
      className="md:hidden sticky bottom-0 z-20 shrink-0 px-3 pt-1.5 pb-2 border-t backdrop-blur-md bg-white/90"
      style={{
        borderColor: theme.border,
      }}
    >
      <div
        className={`grid gap-1 ${
          visibleTabs.length === 3 ? "grid-cols-3" : "grid-cols-2"
        }`}
      >
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative min-h-[46px] rounded-2xl py-2 flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 hover:bg-black/[0.025] ${
                teacherMode ? "px-2 text-xs" : "px-4 text-[13px]"
              } ${tab.isTeacher ? "border-l pl-2.5" : ""}`}
              style={{
                borderColor: tab.isTeacher ? theme.border : undefined,
                color: isActive
                  ? tab.isTeacher
                    ? theme.text
                    : theme.accent
                  : theme.subtext,
                fontWeight: isActive ? 700 : 500,
              }}
              aria-current={isActive ? "page" : undefined}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full"
                  style={{
                    backgroundColor: tab.isTeacher ? theme.text : theme.accent,
                  }}
                />
              ) : null}
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
