// 외부 AI 호출 없이 한국어 조사를 대략 제거한 단어 빈도 계산기

const STOPWORDS = new Set([
  "왜",
  "뭐",
  "뭘",
  "무엇",
  "무슨",
  "어떻게",
  "어떡해",
  "언제",
  "어디",
  "누구",
  "누가",
  "어떤",
  "어떠한",
  "그때",
  "그날",
  "거기",
  "여기",
  "정말",
  "진짜",
  "혹시",
  "지금",
  "그냥",
  "너무",
  "많이",
  "조금",
  "다시",
  "계속",
  "마음",
  "생각",
  "기분",
  "이유",
  "가장",
  "제일",
  "대해",
  "대해서",
  "너는",
  "나는",
  "내가",
  "네가",
  "니가",
  "당신",
]);

const KOREAN_PARTICLES = [
  "에서는",
  "에게는",
  "한테는",
  "으로는",
  "에서도",
  "에게도",
  "한테도",
  "으로도",
  "이라도",
  "이나마",
  "에서",
  "에게",
  "한테",
  "으로",
  "부터",
  "까지",
  "처럼",
  "보다",
  "마다",
  "조차",
  "마저",
  "밖에",
  "이랑",
  "하고",
  "이나",
  "은",
  "는",
  "이",
  "가",
  "을",
  "를",
  "에",
  "로",
  "와",
  "과",
  "랑",
  "도",
  "만",
  "의",
  "께",
  "야",
  "아",
];

function stripKoreanParticles(word: string): string {
  for (const suffix of KOREAN_PARTICLES) {
    if (word.length > suffix.length + 1 && word.endsWith(suffix)) {
      return word.slice(0, word.length - suffix.length);
    }
  }
  return word;
}

export interface WordFrequencyItem {
  word: string;
  count: number;
}

export function extractTopWords(
  questions: string[],
  limit = 5
): WordFrequencyItem[] {
  const counts = new Map<string, number>();

  for (const rawQuestion of questions) {
    const tokens = rawQuestion
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);

    for (const token of tokens) {
      const stripped = stripKoreanParticles(token);
      if (stripped.length < 2) continue;
      if (STOPWORDS.has(stripped) || STOPWORDS.has(token)) continue;
      counts.set(stripped, (counts.get(stripped) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0], "ko-KR");
    })
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}
