import { WORKS, getCharacterById } from "../data/characters";
import { EMOTION_STICKER_MAP } from "../components/EmotionStickers";
import type {
  ChatMessage,
  ClassroomStudentRecord,
  ComparisonEntry,
  ReportItem,
} from "../types";

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/\r?\n/g, " ");
  if (
    sanitized.includes(",") ||
    sanitized.includes('"') ||
    sanitized.includes("\n")
  ) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

function triggerCsvDownload(filename: string, headers: string[], rows: string[][]): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];

  // UTF-8 BOM 포함으로 엑셀 한글 깨짐 방지
  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadRecordsCsv(
  messages: ChatMessage[],
  comparisons: ComparisonEntry[],
  reports: ReportItem[]
): void {
  const headers = [
    "구분",
    "작품",
    "인물",
    "질문 시간",
    "질문",
    "인물 답변",
    "답변 상태",
    "근거 문장",
    "신고 여부",
    "신고 시간",
  ];

  const rows: string[][] = [];

  // 1) 일반 대화 기록 (개인정보 없이 작품·인물·질문·상태·신고 정보만)
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (msg.role !== "student") continue;
    const reply =
      messages[i + 1]?.role === "character" &&
      messages[i + 1]?.workId === msg.workId &&
      messages[i + 1]?.characterId === msg.characterId
        ? messages[i + 1]
        : undefined;

    const workTitle = WORKS[msg.workId]?.title ?? msg.workId;
    const charName = getCharacterById(msg.characterId)?.name ?? msg.characterId;
    const statusLabel = reply
      ? reply.status === "not_in_text"
        ? "작품에 없음"
        : "근거 있음"
      : "-";
    const matchedReport = reply?.reported
      ? reports.find(
          (r) =>
            r.workId === msg.workId &&
            r.characterId === msg.characterId &&
            r.answerText === reply.text
        )
      : undefined;

    rows.push([
      "인물 대화",
      workTitle,
      charName,
      new Date(msg.createdAt).toLocaleString("ko-KR"),
      msg.text,
      reply?.text ?? "",
      statusLabel,
      reply?.evidenceQuote ?? "",
      reply?.reported ? "신고됨" : "해당 없음",
      matchedReport
        ? new Date(matchedReport.reportedAt).toLocaleString("ko-KR")
        : "",
    ]);
  }

  // 2) 인물 비교 기록
  for (const comp of comparisons) {
    const workTitle = WORKS[comp.workId]?.title ?? comp.workId;
    for (const ans of comp.answers) {
      const charName = getCharacterById(ans.characterId)?.name ?? ans.characterId;
      const matchedReport = ans.reported
        ? reports.find(
            (r) =>
              r.workId === comp.workId &&
              r.characterId === ans.characterId &&
              r.answerText === ans.answer
          )
        : undefined;

      rows.push([
        "인물 비교",
        workTitle,
        charName,
        new Date(comp.createdAt).toLocaleString("ko-KR"),
        comp.questionText,
        ans.answer,
        ans.status === "not_in_text" ? "작품에 없음" : "근거 있음",
        ans.evidenceQuote ?? "",
        ans.reported ? "신고됨" : "해당 없음",
        matchedReport
          ? new Date(matchedReport.reportedAt).toLocaleString("ko-KR")
          : "",
      ]);
    }
  }

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`난입_질문기록_${dateTag}.csv`, headers, rows);
}

export function downloadJournalsCsv(students: ClassroomStudentRecord[]): void {
  const headers = [
    "학생 구분",
    "항목",
    "작품",
    "인물",
    "제목/질문/스티커",
    "작품 속 근거 / 같은 점",
    "추론 / 이유 / 다른 점 / 감상문",
    "저장 시간",
  ];

  const rows: string[][] = [];

  for (const stu of students) {
    // 1) 질문과 추론 기록
    for (let i = 0; i < stu.messages.length; i++) {
      const msg = stu.messages[i];
      if (msg.role !== "student") continue;
      const note = stu.reflections[msg.id];
      const workTitle = WORKS[msg.workId]?.title ?? msg.workId;
      const charName = getCharacterById(msg.characterId)?.name ?? msg.characterId;
      if (note?.evidenceText?.trim() || note?.inferenceText?.trim()) {
        rows.push([
          stu.studentLabel,
          "질문·추론",
          workTitle,
          charName,
          msg.text,
          note.evidenceText ?? "",
          note.inferenceText ?? "",
          note.updatedAt ? new Date(note.updatedAt).toLocaleString("ko-KR") : "",
        ]);
      }
    }

    // 2) 마음 스티커
    for (const st of stu.stickers) {
      const workTitle = WORKS[st.workId]?.title ?? st.workId;
      const charName = getCharacterById(st.characterId)?.name ?? st.characterId;
      const labels = st.stickers
        .map((id) => EMOTION_STICKER_MAP[id]?.label ?? id)
        .join(", ");
      rows.push([
        stu.studentLabel,
        "마음 스티커",
        workTitle,
        charName,
        labels,
        st.evidenceText ?? "",
        st.reasonText ?? "",
        new Date(st.updatedAt || st.createdAt).toLocaleString("ko-KR"),
      ]);
    }

    // 3) 인물 비교
    for (const comp of stu.comparisons) {
      const workTitle = WORKS[comp.workId]?.title ?? comp.workId;
      const pairLabel = comp.characterIds
        .map((id) => getCharacterById(id)?.name ?? id)
        .join(" vs ");
      rows.push([
        stu.studentLabel,
        "인물 비교",
        workTitle,
        pairLabel,
        comp.questionText,
        comp.similarityText ?? "",
        comp.differenceText ?? "",
        new Date(comp.updatedAt || comp.createdAt).toLocaleString("ko-KR"),
      ]);
    }

    // 4) 감상문 (여러 편 + 작성 날짜 포함)
    if (Array.isArray(stu.essays)) {
      for (const essay of stu.essays) {
        if (!essay?.content?.trim()) continue;
        rows.push([
          stu.studentLabel,
          "감상문",
          WORKS[essay.workId]?.title ?? essay.workId,
          "-",
          essay.title || "감상문",
          "",
          essay.content,
          new Date(essay.createdAt || stu.updatedAt).toLocaleString("ko-KR"),
        ]);
      }
    }
  }

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`난입_감상기록_${dateTag}.csv`, headers, rows);
}

