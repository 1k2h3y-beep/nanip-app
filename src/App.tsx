import { useCallback, useEffect, useState } from "react";
import { WORKS, getCharacterById } from "./data/characters";
import { HOME_THEME, getWorkTheme } from "./data/themes";
import type {
  ActiveScreen,
  BottomTab,
  CharacterId,
  ChatMessage,
  ClassroomStudentRecord,
  ComparisonEntry,
  EmotionStickerId,
  EmotionStickerNote,
  EssayEntry,
  ReflectionNote,
  ReportItem,
  StudentProfile,
  TeacherQuestion,
  TeacherQuestionTopic,
  WorkId,
} from "./types";
import {
  fetchMyTeacherQuestions,
  getEffectiveWorkText,
  loadComparisons,
  loadCustomTexts,
  loadEssays,
  loadMessages,
  loadMyTeacherQuestions,
  loadReflections,
  loadReports,
  loadStickers,
  resetLegacyBrowserRecordsIfNeeded,
  saveComparisons,
  saveCustomText,
  saveEssays,
  saveMessages,
  saveMyTeacherQuestions,
  saveReflections,
  saveReports,
  saveStickers,
  submitTeacherQuestion,
  syncClassroomJournal,
} from "./utils/storage";
import { BottomNav, DesktopTopBar } from "./components/BottomNav";
import { CharacterSelectScreen } from "./components/CharacterSelectScreen";
import { ChatScreen } from "./components/ChatScreen";
import { CompareScreen } from "./components/CompareScreen";
import { HomeScreen } from "./components/HomeScreen";
import { JournalScreen } from "./components/JournalScreen";
import { StudentLoginScreen } from "./components/StudentLoginScreen";
import { TeacherAnalyticsScreen } from "./components/TeacherAnalyticsScreen";
import { TeacherQuestionSheet } from "./components/TeacherQuestionSheet";

if (typeof window !== "undefined") {
  resetLegacyBrowserRecordsIfNeeded();
}

function pickPreferredArray<T>(serverArr: T[], localArr: T[]): T[] {
  return serverArr.length >= localArr.length ? serverArr : localArr;
}

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>({ type: "home" });

  // 세션 토큰과 사용자 정보는 React 상태(메모리)에만 보관
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(
    null
  );
  const [teacherToken, setTeacherToken] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonEntry[]>([]);
  const [stickers, setStickers] = useState<EmotionStickerNote[]>([]);
  const [reflections, setReflections] = useState<
    Record<string, ReflectionNote>
  >({});
  const [essays, setEssays] = useState<EssayEntry[]>([]);
  const [customTexts, setCustomTexts] = useState<
    Partial<Record<WorkId, string>>
  >(() => loadCustomTexts());
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [myTeacherQuestions, setMyTeacherQuestions] = useState<
    TeacherQuestion[]
  >([]);
  const [teacherQuestionOpen, setTeacherQuestionOpen] = useState(false);
  const [teacherQuestionTopic, setTeacherQuestionTopic] =
    useState<TeacherQuestionTopic>("general");

  const teacherMode = Boolean(teacherToken);
  const activeChatToken = studentToken ?? teacherToken ?? "";
  const activeStudentId = studentProfile?.studentId ?? null;

  const refreshMyQuestions = useCallback(async () => {
    if (!studentToken || !activeStudentId) return;
    const remote = await fetchMyTeacherQuestions(studentToken);
    if (remote) {
      setMyTeacherQuestions(remote);
      saveMyTeacherQuestions(activeStudentId, remote);
    }
  }, [studentToken, activeStudentId]);

  useEffect(() => {
    if (studentToken && activeStudentId) {
      refreshMyQuestions();
    }
  }, [studentToken, activeStudentId, refreshMyQuestions]);

  useEffect(() => {
    if (teacherQuestionOpen && studentToken && activeStudentId) {
      refreshMyQuestions();
    }
  }, [teacherQuestionOpen, studentToken, activeStudentId, refreshMyQuestions]);

  const syncNowToTeacher = useCallback(async () => {
    if (!studentToken || !studentProfile) return false;
    return syncClassroomJournal(studentToken, {
      messages,
      comparisons,
      stickers,
      reflections,
      essays,
      reports,
    });
  }, [
    studentToken,
    studentProfile,
    messages,
    comparisons,
    stickers,
    reflections,
    essays,
    reports,
  ]);

  useEffect(() => {
    if (!studentToken || !studentProfile) return;
    const timer = window.setTimeout(() => {
      syncNowToTeacher();
    }, 800);
    return () => window.clearTimeout(timer);
  }, [studentToken, studentProfile, syncNowToTeacher]);

  const handleStudentLoginSuccess = useCallback(
    async ({
      token,
      student,
      record,
    }: {
      token: string;
      student: StudentProfile;
      record: ClassroomStudentRecord;
    }) => {
      const sid = student.studentId;
      const mergedMessages = pickPreferredArray(
        record.messages ?? [],
        loadMessages(sid)
      );
      const mergedComparisons = pickPreferredArray(
        record.comparisons ?? [],
        loadComparisons(sid)
      );
      const mergedStickers = pickPreferredArray(
        record.stickers ?? [],
        loadStickers(sid)
      );
      const localReflections = loadReflections(sid);
      const mergedReflections =
        Object.keys(record.reflections ?? {}).length >=
        Object.keys(localReflections).length
          ? record.reflections ?? {}
          : localReflections;
      const mergedEssays = pickPreferredArray(
        record.essays ?? [],
        loadEssays(sid)
      );
      const mergedReports = pickPreferredArray(
        record.reports ?? [],
        loadReports(sid)
      );

      saveMessages(sid, mergedMessages);
      saveComparisons(sid, mergedComparisons);
      saveStickers(sid, mergedStickers);
      saveReflections(sid, mergedReflections);
      saveEssays(sid, mergedEssays);
      saveReports(sid, mergedReports);

      setStudentToken(token);
      setStudentProfile(student);
      setTeacherToken(null);
      setMessages(mergedMessages);
      setComparisons(mergedComparisons);
      setStickers(mergedStickers);
      setReflections(mergedReflections);
      setEssays(mergedEssays);
      setReports(mergedReports);
      setMyTeacherQuestions(loadMyTeacherQuestions(sid));
      setScreen({ type: "home" });

      const remoteQuestions = await fetchMyTeacherQuestions(token);
      if (remoteQuestions) {
        setMyTeacherQuestions(remoteQuestions);
        saveMyTeacherQuestions(sid, remoteQuestions);
      }
    },
    []
  );

  const handleTeacherOnlyLoginSuccess = useCallback((token: string) => {
    setTeacherToken(token);
    setStudentToken(null);
    setStudentProfile(null);
    setMessages([]);
    setComparisons([]);
    setStickers([]);
    setReflections({});
    setEssays([]);
    setReports([]);
    setMyTeacherQuestions([]);
    setScreen({ type: "teacher_analytics" });
  }, []);

  const handleTeacherLoginFromHome = useCallback((token: string) => {
    setTeacherToken(token);
  }, []);

  const handleLogout = useCallback(() => {
    setStudentToken(null);
    setTeacherToken(null);
    setStudentProfile(null);
    setMessages([]);
    setComparisons([]);
    setStickers([]);
    setReflections({});
    setEssays([]);
    setReports([]);
    setMyTeacherQuestions([]);
    setTeacherQuestionOpen(false);
    setScreen({ type: "home" });
  }, []);

  const handleExitTeacherMode = useCallback(() => {
    if (!studentProfile) {
      handleLogout();
      return;
    }
    setTeacherToken(null);
    setScreen((curr) =>
      curr.type === "teacher_analytics" ? { type: "home" } : curr
    );
  }, [studentProfile, handleLogout]);

  const handleOpenTeacherQuestion = useCallback(
    (topic: TeacherQuestionTopic = "general") => {
      setTeacherQuestionTopic(topic);
      setTeacherQuestionOpen(true);
    },
    []
  );

  const handleSubmitTeacherQuestion = useCallback(
    async (topic: TeacherQuestionTopic, questionText: string) => {
      if (!studentToken || !activeStudentId) return false;
      const created = await submitTeacherQuestion(studentToken, {
        topic,
        questionText,
      });
      if (!created) return false;
      setMyTeacherQuestions((prev) => {
        const next = [created, ...prev];
        saveMyTeacherQuestions(activeStudentId, next);
        return next;
      });
      return true;
    },
    [studentToken, activeStudentId]
  );

  const handleSaveCustomText = useCallback((workId: WorkId, text: string) => {
    const updated = saveCustomText(workId, text);
    setCustomTexts(updated);
  }, []);

  const handleAddTurn = useCallback(
    (studentMsg: ChatMessage, characterMsg: ChatMessage) => {
      setMessages((prev) => {
        const next = [...prev, studentMsg, characterMsg];
        if (activeStudentId) saveMessages(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleReportMessage = useCallback(
    (messageId: string, questionText: string) => {
      const target = messages.find((m) => m.id === messageId);
      if (!target || target.reported) return;

      const work = WORKS[target.workId];
      const character = getCharacterById(target.characterId);
      const newReport: ReportItem = {
        id: `rep-${Date.now()}`,
        workId: target.workId,
        workTitle: work.title,
        characterId: target.characterId,
        characterName: character?.name ?? target.characterId,
        questionText,
        answerText: target.text,
        evidenceQuote: target.evidenceQuote,
        reportedAt: new Date().toISOString(),
      };

      setReports((prev) => {
        const next = [newReport, ...prev];
        if (activeStudentId) saveReports(activeStudentId, next);
        return next;
      });

      setMessages((prev) => {
        const nextMessages = prev.map((m) =>
          m.id === messageId ? { ...m, reported: true } : m
        );
        if (activeStudentId) saveMessages(activeStudentId, nextMessages);
        return nextMessages;
      });
    },
    [messages, activeStudentId]
  );

  const handleAddComparison = useCallback(
    (entry: ComparisonEntry) => {
      setComparisons((prev) => {
        const next = [...prev, entry];
        if (activeStudentId) saveComparisons(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleUpdateComparisonNote = useCallback(
    (
      comparisonId: string,
      field: "similarityText" | "differenceText",
      value: string
    ) => {
      setComparisons((prev) => {
        const next = prev.map((item) =>
          item.id === comparisonId
            ? {
                ...item,
                [field]: value,
                updatedAt: new Date().toISOString(),
              }
            : item
        );
        if (activeStudentId) saveComparisons(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleReportComparisonAnswer = useCallback(
    (comparisonId: string, characterId: CharacterId) => {
      const comp = comparisons.find((c) => c.id === comparisonId);
      if (!comp) return;
      const targetAns = comp.answers.find((a) => a.characterId === characterId);
      if (!targetAns || targetAns.reported) return;

      const work = WORKS[comp.workId];
      const character = getCharacterById(characterId);
      const newReport: ReportItem = {
        id: `rep-${Date.now()}`,
        workId: comp.workId,
        workTitle: work.title,
        characterId,
        characterName: character?.name ?? characterId,
        questionText: comp.questionText,
        answerText: targetAns.answer,
        evidenceQuote: targetAns.evidenceQuote,
        reportedAt: new Date().toISOString(),
      };

      setReports((prev) => {
        const next = [newReport, ...prev];
        if (activeStudentId) saveReports(activeStudentId, next);
        return next;
      });

      setComparisons((prev) => {
        const next = prev.map((c) => {
          if (c.id !== comparisonId) return c;
          const updatedAnswers = c.answers.map((a) =>
            a.characterId === characterId ? { ...a, reported: true } : a
          ) as ComparisonEntry["answers"];
          return { ...c, answers: updatedAnswers };
        });
        if (activeStudentId) saveComparisons(activeStudentId, next);
        return next;
      });
    },
    [comparisons, activeStudentId]
  );

  const handleSaveStickerNote = useCallback(
    (payload: {
      id?: string;
      workId: WorkId;
      characterId: CharacterId;
      stickers: EmotionStickerId[];
      evidenceText: string;
      reasonText: string;
    }) => {
      const now = new Date().toISOString();
      setStickers((prev) => {
        let next: EmotionStickerNote[];
        if (payload.id) {
          next = prev.map((item) =>
            item.id === payload.id
              ? {
                  ...item,
                  stickers: payload.stickers,
                  evidenceText: payload.evidenceText,
                  reasonText: payload.reasonText,
                  updatedAt: now,
                }
              : item
          );
        } else {
          const created: EmotionStickerNote = {
            id: `stk-${Date.now()}`,
            workId: payload.workId,
            characterId: payload.characterId,
            stickers: payload.stickers,
            evidenceText: payload.evidenceText,
            reasonText: payload.reasonText,
            createdAt: now,
            updatedAt: now,
          };
          next = [...prev, created];
        }
        if (activeStudentId) saveStickers(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleUpdateReflection = useCallback(
    (
      questionId: string,
      field: "evidenceText" | "inferenceText",
      value: string
    ) => {
      setReflections((prev) => {
        const existing = prev[questionId] ?? {
          questionId,
          evidenceText: "",
          inferenceText: "",
          updatedAt: "",
        };
        const next: Record<string, ReflectionNote> = {
          ...prev,
          [questionId]: {
            ...existing,
            [field]: value,
            updatedAt: new Date().toISOString(),
          },
        };
        if (activeStudentId) saveReflections(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleSaveEssay = useCallback(
    (payload: {
      id?: string;
      workId: WorkId;
      title: string;
      content: string;
    }) => {
      const now = new Date().toISOString();
      setEssays((prev) => {
        let next: EssayEntry[];
        if (payload.id) {
          next = prev.map((item) =>
            item.id === payload.id
              ? {
                  ...item,
                  title: payload.title,
                  content: payload.content,
                  updatedAt: now,
                }
              : item
          );
        } else {
          const created: EssayEntry = {
            id: `essay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            workId: payload.workId,
            title: payload.title,
            content: payload.content,
            createdAt: now,
            updatedAt: now,
          };
          next = [created, ...prev];
        }
        if (activeStudentId) saveEssays(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleDeleteEssay = useCallback(
    (essayId: string) => {
      setEssays((prev) => {
        const next = prev.filter((item) => item.id !== essayId);
        if (activeStudentId) saveEssays(activeStudentId, next);
        return next;
      });
    },
    [activeStudentId]
  );

  const handleSelectBottomTab = (tab: BottomTab) => {
    if (tab === "bookshelf") {
      setScreen({ type: "home" });
    } else if (tab === "journal") {
      setScreen({ type: "journal" });
    } else if (tab === "teacher" && teacherMode) {
      setScreen({ type: "teacher_analytics" });
    }
  };

  // 로그인 전에는 입장 화면 표시
  if (!studentProfile && !teacherToken) {
    return (
      <StudentLoginScreen
        onStudentLoginSuccess={handleStudentLoginSuccess}
        onTeacherLoginSuccess={handleTeacherOnlyLoginSuccess}
      />
    );
  }

  const activeBottomTab: BottomTab =
    screen.type === "journal"
      ? "journal"
      : screen.type === "teacher_analytics"
      ? "teacher"
      : "bookshelf";

  const showBottomNav =
    screen.type === "home" ||
    screen.type === "character_select" ||
    screen.type === "journal" ||
    screen.type === "teacher_analytics";

  const navTheme =
    screen.type === "character_select"
      ? getWorkTheme(screen.workId)
      : HOME_THEME;

  const activeTheme =
    screen.type === "character_select" ||
    screen.type === "chat" ||
    screen.type === "compare"
      ? getWorkTheme(screen.workId)
      : HOME_THEME;

  const isViewportLockedScreen =
    screen.type === "chat" || screen.type === "compare";

  const getWorkText = (workId: WorkId) =>
    getEffectiveWorkText(workId, customTexts);

  return (
    <div
      className={`w-full flex flex-col ${
        isViewportLockedScreen ? "h-dvh overflow-hidden" : "min-h-dvh"
      }`}
      style={{ backgroundColor: activeTheme.bg, color: activeTheme.text }}
    >
      {showBottomNav ? (
        <DesktopTopBar
          activeTab={activeBottomTab}
          teacherMode={teacherMode}
          showQuestionButton={Boolean(studentProfile)}
          userLabel={studentProfile ? studentProfile.studentLabel : "선생님"}
          theme={navTheme}
          onSelectTab={handleSelectBottomTab}
          onOpenTeacherQuestion={() =>
            handleOpenTeacherQuestion(
              screen.type === "character_select" ? screen.workId : "general"
            )
          }
          onLogout={handleLogout}
        />
      ) : null}

      <div className="flex-1 flex flex-col min-h-0">
        {screen.type === "home" ? (
          <HomeScreen
            studentProfile={studentProfile}
            teacherMode={teacherMode}
            onTeacherLoginSuccess={handleTeacherLoginFromHome}
            onExitTeacherMode={handleExitTeacherMode}
            onLogout={handleLogout}
            onEnterWork={(workId) =>
              setScreen({ type: "character_select", workId })
            }
            onSelectCharacter={(workId, characterId) =>
              setScreen({ type: "chat", workId, characterId })
            }
            customTexts={customTexts}
            getWorkText={getWorkText}
            onSaveCustomText={handleSaveCustomText}
            messages={messages}
            reports={reports}
            stickers={stickers}
            myTeacherQuestions={myTeacherQuestions}
            onOpenTeacherQuestion={() => handleOpenTeacherQuestion("general")}
          />
        ) : null}

        {screen.type === "character_select" ? (
          <CharacterSelectScreen
            workId={screen.workId}
            messages={messages}
            comparisons={comparisons}
            onBackHome={() => setScreen({ type: "home" })}
            onSelectCharacter={(characterId: CharacterId) =>
              setScreen({
                type: "chat",
                workId: screen.workId,
                characterId,
              })
            }
            onStartCompare={(characterIds) =>
              setScreen({
                type: "compare",
                workId: screen.workId,
                characterIds,
              })
            }
          />
        ) : null}

        {screen.type === "chat" ? (
          <ChatScreen
            authToken={activeChatToken}
            workId={screen.workId}
            characterId={screen.characterId}
            fullText={getWorkText(screen.workId)}
            messages={messages}
            comparisons={comparisons}
            onAddTurn={handleAddTurn}
            onReportMessage={handleReportMessage}
            onSaveStickerNote={handleSaveStickerNote}
            onSwitchCharacter={(characterId) =>
              setScreen({
                type: "chat",
                workId: screen.workId,
                characterId,
              })
            }
            onStartCompare={(characterIds) =>
              setScreen({
                type: "compare",
                workId: screen.workId,
                characterIds,
              })
            }
            onBackToCharacters={() =>
              setScreen({
                type: "character_select",
                workId: screen.workId,
              })
            }
            onGoToJournal={() => setScreen({ type: "journal" })}
            onOpenTeacherQuestion={() =>
              handleOpenTeacherQuestion(screen.workId)
            }
          />
        ) : null}

        {screen.type === "compare" ? (
          <CompareScreen
            authToken={activeChatToken}
            workId={screen.workId}
            characterIds={screen.characterIds}
            fullText={getWorkText(screen.workId)}
            messages={messages}
            comparisons={comparisons}
            onAddComparison={handleAddComparison}
            onUpdateComparisonNote={handleUpdateComparisonNote}
            onReportComparisonAnswer={handleReportComparisonAnswer}
            onSwitchCharacter={(characterId) =>
              setScreen({
                type: "chat",
                workId: screen.workId,
                characterId,
              })
            }
            onBackToCharacters={() =>
              setScreen({
                type: "character_select",
                workId: screen.workId,
              })
            }
            onGoToJournal={() => setScreen({ type: "journal" })}
            onOpenTeacherQuestion={() =>
              handleOpenTeacherQuestion(screen.workId)
            }
          />
        ) : null}

        {screen.type === "journal" ? (
          <JournalScreen
            teacherMode={teacherMode}
            messages={messages}
            comparisons={comparisons}
            stickers={stickers}
            reflections={reflections}
            essays={essays}
            onUpdateReflection={handleUpdateReflection}
            onUpdateComparisonNote={handleUpdateComparisonNote}
            onSaveStickerNote={handleSaveStickerNote}
            onSaveEssay={handleSaveEssay}
            onDeleteEssay={handleDeleteEssay}
            onGoToBookshelf={() => setScreen({ type: "home" })}
            onOpenTeacherQuestion={() => handleOpenTeacherQuestion("general")}
            onSyncToTeacher={syncNowToTeacher}
          />
        ) : null}

        {screen.type === "teacher_analytics" && teacherToken ? (
          <TeacherAnalyticsScreen
            authToken={teacherToken}
            studentProfile={studentProfile}
            messages={messages}
            comparisons={comparisons}
            stickers={stickers}
            reflections={reflections}
            essays={essays}
            reports={reports}
            getWorkText={getWorkText}
            onTeacherQuestionsUpdated={refreshMyQuestions}
          />
        ) : null}
      </div>

      {showBottomNav ? (
        <BottomNav
          activeTab={activeBottomTab}
          teacherMode={teacherMode}
          theme={navTheme}
          onSelectTab={handleSelectBottomTab}
        />
      ) : null}

      <TeacherQuestionSheet
        open={teacherQuestionOpen}
        onClose={() => setTeacherQuestionOpen(false)}
        theme={activeTheme}
        defaultTopic={teacherQuestionTopic}
        myQuestions={myTeacherQuestions}
        onSubmitQuestion={handleSubmitTeacherQuestion}
      />
    </div>
  );
}
