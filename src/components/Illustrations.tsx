import React from "react";
import type { CharacterId, ThemeConfig } from "../types";

const CHARACTER_MEDALLION_STYLES: Record<
  CharacterId,
  { gradStart: string; gradEnd: string; ring: string }
> = {
  jeomsuni: {
    gradStart: "#FFF0F5",
    gradEnd: "#FFD5E3",
    ring: "#F2B5C9",
  },
  na: {
    gradStart: "#FFF6EE",
    gradEnd: "#FFE5D2",
    ring: "#EDC7B0",
  },
  honggildong: {
    gradStart: "#E6F6F3",
    gradEnd: "#C5E8E1",
    ring: "#98CBC1",
  },
  hongpanseo: {
    gradStart: "#EAF2F8",
    gradEnd: "#CFE0EE",
    ring: "#A9C3D8",
  },
  choran: {
    gradStart: "#F6EBF1",
    gradEnd: "#E9CEDC",
    ring: "#D1A9BE",
  },
};

const CharacterSymbolSvg: React.FC<{ characterId: CharacterId }> = ({
  characterId,
}) => {
  switch (characterId) {
    // 점순이: 붉은 동백꽃과 댕기 리본
    case "jeomsuni":
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-[74%] h-[74%]" aria-hidden="true">
          {/* 초록 잎 두 장 */}
          <path
            d="M12 31 C8 25, 11 18, 18 19 C21 23, 19 29, 12 31 Z"
            fill="#5BB17B"
            stroke="#2E6F46"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M36 31 C40 25, 37 18, 30 19 C27 23, 29 29, 36 31 Z"
            fill="#5BB17B"
            stroke="#2E6F46"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* 동백 꽃잎 5장 */}
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M24 22 C18.5 17.5, 17.5 9.5, 24 8 C30.5 9.5, 29.5 17.5, 24 22 Z"
              fill="#F65B8D"
              stroke="#B31E50"
              strokeWidth="1.2"
              strokeLinejoin="round"
              transform={`rotate(${deg} 24 22)`}
            />
          ))}
          {/* 꽃술 */}
          <circle cx="24" cy="22" r="4.2" fill="#FFE066" stroke="#D18E00" strokeWidth="1.2" />
          <circle cx="22.8" cy="21.2" r="0.8" fill="#B56800" />
          <circle cx="25.2" cy="21.2" r="0.8" fill="#B56800" />
          <circle cx="24" cy="23.2" r="0.8" fill="#B56800" />
          {/* 붉은 댕기 리본 포인트 */}
          <path
            d="M20 34 L24 31.5 L28 34 L29.5 40.5 L24 37 L18.5 40.5 Z"
            fill="#C2255C"
            stroke="#87143D"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </svg>
      );

    // '나': 김이 모락모락 나는 따뜻한 감자와 보리 이삭 포인트
    case "na":
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-[74%] h-[74%]" aria-hidden="true">
          {/* 모락모락 올라오는 따뜻한 김 */}
          <path
            d="M19 15 Q17.5 12 19.5 9.5"
            stroke="#C27D57"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M24 13.5 Q22.5 10.5 24.5 8"
            stroke="#C27D57"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M29 15 Q27.5 12 29.5 9.5"
            stroke="#C27D57"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* 소박한 알감자 */}
          <path
            d="M11 28 C10 21, 16.5 17.5, 24.5 18 C32.5 18.5, 38 22.5, 37 29.5 C36 35.5, 29 38, 22 37.5 C15 37, 11.5 33.5, 11 28 Z"
            fill="#EBB97B"
            stroke="#7A4E2D"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* 감자 반쪽 따뜻한 속살 하이라이트 */}
          <path
            d="M15 24.5 C17.5 21.5, 22 21, 26 21.8"
            stroke="#FFF4DC"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* 감자 껍질 점 & 순박한 미소 */}
          <circle cx="30" cy="24.5" r="1.1" fill="#9E6A41" />
          <circle cx="19" cy="27.5" r="1.2" fill="#3B2A33" />
          <circle cx="28" cy="27.5" r="1.2" fill="#3B2A33" />
          <path
            d="M21.5 31 Q23.5 33 25.5 31"
            stroke="#3B2A33"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* 옆에 꽂힌 작은 초록 풀잎 */}
          <path
            d="M34 33 C37 29, 41 30, 40 34.5 C38 37, 35 36.5, 34 33 Z"
            fill="#6AB884"
            stroke="#3A7D51"
            strokeWidth="1.2"
          />
        </svg>
      );

    // 홍길동: 조선의 갓과 떠가는 구름·도술 부채
    case "honggildong":
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-[78%] h-[78%]" aria-hidden="true">
          {/* 뒤쪽 은은한 구름 */}
          <path
            d="M8 31 Q13 27 19 30 Q24 27 29 30"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* 조선 선비 갓 (모자) */}
          <path
            d="M18.5 20 L20 10.5 C20.4 9, 27.6 9, 28 10.5 L29.5 20 Z"
            fill="#1D3342"
            stroke="#0E222E"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* 갓 챙 */}
          <ellipse
            cx="24"
            cy="20.5"
            rx="15"
            ry="3.6"
            fill="#243D4F"
            stroke="#0E222E"
            strokeWidth="1.3"
          />
          {/* 갓끈과 호박 구슬 */}
          <path
            d="M19 23.5 Q24 31 29 23.5"
            stroke="#0E222E"
            strokeWidth="1.2"
            fill="none"
          />
          <circle cx="24" cy="27.2" r="1.6" fill="#E6B245" />
          {/* 펄럭이는 두루마기/부채 모티브 */}
          <path
            d="M14 35 C17 30, 31 30, 34 35 L24 38.5 Z"
            fill="#0F5E78"
            stroke="#0B3E50"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line x1="24" y1="38.5" x2="18.5" y2="33" stroke="#C6E5DF" strokeWidth="1" />
          <line x1="24" y1="38.5" x2="24" y2="32" stroke="#C6E5DF" strokeWidth="1" />
          <line x1="24" y1="38.5" x2="29.5" y2="33" stroke="#C6E5DF" strokeWidth="1" />
        </svg>
      );

    // 홍 판서: 사모 관모와 금빛 학 흉배 문양
    case "hongpanseo":
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-[76%] h-[76%]" aria-hidden="true">
          {/* 사모 날개 (양쪽 뿔) */}
          <path
            d="M15 17.5 C10 17.5, 8 20, 9 22.5 C11 23, 14.5 22, 16 20.5 Z"
            fill="#274056"
            stroke="#142636"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M33 17.5 C38 17.5, 40 20, 39 22.5 C37 23, 33.5 22, 32 20.5 Z"
            fill="#274056"
            stroke="#142636"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* 사모 본체 */}
          <path
            d="M16 23 L16.8 14 C17.5 10.5, 30.5 10.5, 31.2 14 L32 23 Z"
            fill="#1D3448"
            stroke="#142636"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* 금빛 관대/장식 */}
          <path d="M16.5 18.5 H31.5" stroke="#DFB15B" strokeWidth="1.5" strokeLinecap="round" />
          {/* 흉배(관복 가슴 문양) */}
          <rect
            x="14.5"
            y="26.5"
            width="19"
            height="13.5"
            rx="3.5"
            fill="#175D77"
            stroke="#DFB15B"
            strokeWidth="1.4"
          />
          {/* 학 날개와 구름 선 */}
          <path
            d="M18.5 34.5 Q24 29 29.5 34.5"
            stroke="#F4D58D"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="24" cy="31.2" r="1.5" fill="#F4D58D" />
        </svg>
      );

    // 초란: 옥비녀와 초승달·매화 꽃잎
    case "choran":
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-[76%] h-[76%]" aria-hidden="true">
          {/* 뒤쪽 둥근 달빛 실루엣 */}
          <path
            d="M32 13 C26 14, 23 20, 26 26 C29 31, 35 32, 38 29 C33 34, 24 33, 21 27 C18 21, 21 13, 28 11.5 C29.5 11.2, 31 11.8, 32 13 Z"
            fill="#F4D58D"
            opacity="0.85"
          />
          {/* 비스듬히 놓인 옥비녀 */}
          <line
            x1="12"
            y1="34"
            x2="35"
            y2="15"
            stroke="#2B8A7E"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="35.5" cy="14.5" r="3.4" fill="#46B2A4" stroke="#1F665D" strokeWidth="1.2" />
          <circle cx="35.5" cy="14.5" r="1.2" fill="#FFF7DF" />
          {/* 자주빛 매화 꽃송이 */}
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx="17"
              cy="22.2"
              r="3.3"
              fill="#9E3B68"
              stroke="#6B2043"
              strokeWidth="0.9"
              transform={`rotate(${deg} 17 26)`}
            />
          ))}
          <circle cx="17" cy="26" r="2.1" fill="#F9DC7A" />
        </svg>
      );
  }
};

export const CharacterAvatar: React.FC<{
  characterId: CharacterId;
  avatarChar: string;
  name: string;
  lightBg: string;
  textColor: string;
  sizeClass?: string;
  roundedClass?: string;
}> = ({
  characterId,
  name,
  lightBg,
  sizeClass = "w-12 h-12",
  roundedClass = "rounded-full",
}) => {
  const palette = CHARACTER_MEDALLION_STYLES[characterId];

  return (
    <div
      className={`${sizeClass} ${roundedClass} shrink-0 relative flex items-center justify-center select-none ring-2 ring-white`}
      style={{
        background: palette
          ? `linear-gradient(145deg, ${palette.gradStart} 0%, ${palette.gradEnd} 100%)`
          : lightBg,
        boxShadow: palette
          ? `inset 0 0 0 1px ${palette.ring}, 0 6px 14px -8px rgba(35,16,24,0.18)`
          : undefined,
      }}
      role="img"
      aria-label={`${name} 상징 아이콘`}
    >
      <CharacterSymbolSvg characterId={characterId} />
    </div>
  );
};

export const HomeBackgroundDecor: React.FC = () => {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient
            id="home-ambient-rose"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(200 130) scale(480)"
          >
            <stop offset="0%" stopColor="#FFD3E2" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#FFEBF1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFF6F1" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id="home-ambient-celadon"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(1240 160) scale(460)"
          >
            <stop offset="0%" stopColor="#C4E8E0" stopOpacity="0.72" />
            <stop offset="60%" stopColor="#E6F5F2" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFF6F1" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id="home-ambient-warm"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(720 340) scale(520 260)"
          >
            <stop offset="0%" stopColor="#FFE6D6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFF6F1" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id="home-bottom-glow"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(1150 790) scale(380)"
          >
            <stop offset="0%" stopColor="#D4EBE6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFF6F1" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="720" cy="340" rx="520" ry="260" fill="url(#home-ambient-warm)" />
        <circle cx="200" cy="130" r="480" fill="url(#home-ambient-rose)" />
        <circle cx="1240" cy="160" r="460" fill="url(#home-ambient-celadon)" />
        <circle cx="1150" cy="790" r="380" fill="url(#home-bottom-glow)" />

        {/* 우아한 이중 아치 선 */}
        <path
          d="M70 215 Q720 96 1370 215"
          stroke="#E8C6BB"
          strokeWidth="1.4"
          opacity="0.65"
        />
        <path
          d="M170 236 Q720 132 1270 236"
          stroke="#E8C6BB"
          strokeWidth="1"
          strokeDasharray="5 7"
          opacity="0.55"
        />

        {/* 떠다니는 은은한 말풍선 실루엣 (왼쪽 상단) */}
        <g transform="translate(82, 232)" opacity="0.55">
          <path
            d="M4 18 C4 8, 14 2, 28 2 C42 2, 52 8, 52 18 C52 28, 42 34, 28 34 C24 34, 20 33.2, 16.5 31.8 L8 37 L11 28.5 C6.6 25.8, 4 22.1, 4 18 Z"
            fill="#FFFFFF"
            stroke="#F2B8C9"
            strokeWidth="1.6"
          />
          <circle cx="21" cy="18" r="2" fill="#E66994" opacity="0.65" />
          <circle cx="28" cy="18" r="2" fill="#E66994" opacity="0.65" />
          <circle cx="35" cy="18" r="2" fill="#E66994" opacity="0.65" />
        </g>

        {/* 떠다니는 은은한 말풍선 실루엣 (오른쪽 중단) */}
        <g transform="translate(1290, 290)" opacity="0.55">
          <path
            d="M4 18 C4 8, 14 2, 28 2 C42 2, 52 8, 52 18 C52 28, 42 34, 28 34 C24 34, 20 33.2, 16.5 31.8 L44 37 L41 28.5 C47 25.8, 52 22.1, 52 18 Z"
            fill="#FFFFFF"
            stroke="#98CEC3"
            strokeWidth="1.6"
          />
          <line x1="17" y1="15" x2="39" y2="15" stroke="#3F8E9B" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <line x1="17" y1="21" x2="31" y2="21" stroke="#3F8E9B" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
        </g>

        {/* 왼쪽 동백 꽃봉오리와 흩날리는 꽃잎들 */}
        <g transform="translate(105, 84)" opacity="0.72">
          <circle cx="24" cy="24" r="18" fill="#FFE6EE" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M24 24 C19 19, 18 11, 24 9 C30 11, 29 19, 24 24 Z"
              fill="#FF98B9"
              opacity="0.75"
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="4" fill="#FFD95E" />
        </g>
        <path
          d="M174 176 C181 168, 191 171, 189 180 C186 187, 177 185, 174 176 Z"
          fill="#F4A7BF"
          opacity="0.55"
        />
        <path
          d="M78 390 C85 381, 95 384, 93 393 C90 399, 81 398, 78 390 Z"
          fill="#FF9AB8"
          opacity="0.45"
        />
        <path
          d="M168 62 L171 70 L179 73 L171 76 L168 84 L165 76 L157 73 L165 70 Z"
          fill="#E79BB2"
          opacity="0.7"
        />

        {/* 오른쪽 잔잔한 청자빛 구름 & 작은 별 반짝임 */}
        <path
          d="M1220 122 Q1248 106 1276 120 Q1300 108 1326 124"
          stroke="#95CBC1"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M1248 142 Q1270 132 1292 142"
          stroke="#B5DCD5"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M1265 188 C1271 180, 1280 183, 1278 191 C1276 196, 1268 196, 1265 188 Z"
          fill="#8BC4BA"
          opacity="0.55"
        />
        <path
          d="M1284 74 L1287 81 L1294 84 L1287 87 L1284 94 L1281 87 L1274 84 L1281 81 Z"
          fill="#84BEB4"
          opacity="0.65"
        />

        {/* 하단 잔잔한 책갈피 곡선과 작은 꽃잎 */}
        <path
          d="M40 818 Q410 768 740 824 T1400 802"
          stroke="#E5C8BE"
          strokeWidth="1.4"
          opacity="0.55"
        />
        <path
          d="M1320 740 C1327 732, 1336 735, 1334 743 C1331 749, 1323 748, 1320 740 Z"
          fill="#9FD1C8"
          opacity="0.48"
        />
      </svg>
    </div>
  );
};

export const MascotBubble: React.FC<{ className?: string }> = ({
  className = "w-28 h-24",
}) => {
  return (
    <svg
      className={`${className} animate-mascot-float`}
      viewBox="0 0 144 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="난입 책방 말풍선 캐릭터"
    >
      <defs>
        <linearGradient
          id="mascot-body-grad"
          x1="72"
          y1="18"
          x2="72"
          y2="94"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="78%" stopColor="#FFFDFB" />
          <stop offset="100%" stopColor="#FFEBF1" />
        </linearGradient>
        <radialGradient
          id="mascot-halo"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(72 56) scale(58 44)"
        >
          <stop offset="0%" stopColor="#FFDCE6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FFF6F1" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 뒤쪽 은은한 후광 */}
      <ellipse cx="72" cy="56" rx="58" ry="44" fill="url(#mascot-halo)" />

      {/* 바닥 부드러운 그림자 */}
      <ellipse cx="72" cy="108" rx="30" ry="4.5" fill="#DFC5BC" opacity="0.55" />

      {/* 머리 위 동백 꽃잎과 초록 잎 새싹 */}
      <path
        d="M52 22 C46 13, 36 15, 39 23 C41 27.5, 47 27.5, 52 24 Z"
        fill="#FF86AE"
        stroke="#3B2A33"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M54 21.5 C54 11, 64 9, 65 18.5 C65 23, 59 25.5, 54 23.5 Z"
        fill="#5EB07B"
        stroke="#3B2A33"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* 오른쪽 위 작은 대화 말풍선 */}
      <g transform="translate(106, 14)">
        <path
          d="M2 10 C2 4.5, 7.5 1, 14.5 1 C21.5 1, 27 4.5, 27 10 C27 15.5, 21.5 19, 14.5 19 C12.4 19, 10.3 18.6, 8.5 17.9 L4 20.8 L5.6 16.2 C3.4 14.6, 2 12.5, 2 10 Z"
          fill="#FFE2EC"
          stroke="#3B2A33"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="10.5" cy="10" r="1.4" fill="#C2255C" />
        <circle cx="14.5" cy="10" r="1.4" fill="#C2255C" />
        <circle cx="18.5" cy="10" r="1.4" fill="#C2255C" />
      </g>

      {/* 말풍선 몸통 + 꼬리 */}
      <path
        d="M72 19 C42.5 19, 23 34.5, 23 56.5 C23 69.8, 30.8 81, 43.2 87 C42.2 92.6, 38.8 97.2, 36 99.6 C42.8 99.1, 51.4 96.2, 57.5 91.2 C62.1 92.3, 67 92.9, 72 92.9 C101.5 92.9, 121 77.5, 121 56.5 C121 34.5, 101.5 19, 72 19 Z"
        fill="url(#mascot-body-grad)"
        stroke="#3B2A33"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />

      {/* 볼터치 */}
      <ellipse cx="47.5" cy="60.5" rx="6.5" ry="3.8" fill="#FFA4C0" opacity="0.62" />
      <ellipse cx="96.5" cy="60.5" rx="6.5" ry="3.8" fill="#FFA4C0" opacity="0.62" />

      {/* 눈 */}
      <circle cx="56" cy="52" r="3.9" fill="#3B2A33" />
      <circle cx="88" cy="52" r="3.9" fill="#3B2A33" />
      <circle cx="54.7" cy="50.5" r="1.3" fill="#FFFFFF" />
      <circle cx="86.7" cy="50.5" r="1.3" fill="#FFFFFF" />

      {/* 미소 */}
      <path
        d="M66 59.8 Q72 65.8 78 59.8"
        stroke="#3B2A33"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* 앞에 펼쳐 든 미니 책 */}
      <g transform="translate(49, 73)">
        <path
          d="M2 6 L23 9.5 L44 6 L44 23.5 L23 27 L2 23.5 Z"
          fill="#0F5E78"
          stroke="#3B2A33"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 4 C11 2.6, 18 4, 23 7.8 L23 24.5 C18 21.2, 11 20.4, 4.5 21.2 Z"
          fill="#FFFDF9"
          stroke="#3B2A33"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M41.5 4 C35 2.6, 28 4, 23 7.8 L23 24.5 C28 21.2, 35 20.4, 41.5 21.2 Z"
          fill="#FFF6F1"
          stroke="#3B2A33"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <line x1="8.5" y1="9.5" x2="18" y2="11" stroke="#C2255C" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="8.5" y1="13.8" x2="17" y2="15.2" stroke="#BDA2AB" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="28" y1="11" x2="37.5" y2="9.5" stroke="#0F5E78" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="29" y1="15.2" x2="37.5" y2="13.8" stroke="#8FB7C0" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* 작은 손 */}
      <circle cx="50" cy="83" r="4" fill="#FFFFFF" stroke="#3B2A33" strokeWidth="1.9" />
      <circle cx="94" cy="83" r="4" fill="#FFFFFF" stroke="#3B2A33" strokeWidth="1.9" />
    </svg>
  );
};

export const CamelliaIllustration: React.FC<{ className?: string }> = ({
  className = "w-24 h-24",
}) => {
  return (
    <svg
      className={className}
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="camellia-outer" x1="25" y1="18" x2="85" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF97B8" />
          <stop offset="100%" stopColor="#E6497C" />
        </linearGradient>
        <linearGradient id="camellia-inner" x1="35" y1="30" x2="75" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF729F" />
          <stop offset="100%" stopColor="#C2255C" />
        </linearGradient>
        <linearGradient id="camellia-leaf" x1="15" y1="40" x2="95" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#65B883" />
          <stop offset="100%" stopColor="#3B8757" />
        </linearGradient>
      </defs>

      {/* 은은한 뒷배경 원 */}
      <circle cx="56" cy="56" r="46" fill="#FFFFFF" opacity="0.52" />

      {/* 동백 잎사귀 */}
      <path
        d="M23 73 C12 63, 13 47, 27 42 C37 48, 41 60, 35 72 C31 75, 27 75, 23 73 Z"
        fill="url(#camellia-leaf)"
        stroke="#2E6F46"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M19 48 C25 54, 29 62, 32 70"
        stroke="#2E6F46"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M79 84 C91 81, 98 67, 91 54 C80 52, 69 61, 68 75 C70 80, 74 84, 79 84 Z"
        fill="url(#camellia-leaf)"
        stroke="#2E6F46"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M87 60 C80 65, 75 72, 71 79"
        stroke="#2E6F46"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M68 23 C76 15, 88 18, 88 28 C82 34, 73 34, 67 28 Z"
        fill="#69BA86"
        stroke="#2E6F46"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* 바깥 꽃잎 5장 */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={`outer-${deg}`}
          d="M56 54 C42 42, 39 21, 56 17 C73 21, 70 42, 56 54 Z"
          fill="url(#camellia-outer)"
          stroke="#B01E52"
          strokeWidth="1.4"
          strokeLinejoin="round"
          transform={`rotate(${deg} 56 55)`}
        />
      ))}

      {/* 안쪽 겹 꽃잎 5장 */}
      {[36, 108, 180, 252, 324].map((deg) => (
        <path
          key={`inner-${deg}`}
          d="M56 55 C45 45, 44 29, 56 26 C68 29, 67 45, 56 55 Z"
          fill="url(#camellia-inner)"
          stroke="#9E1947"
          strokeWidth="1.3"
          strokeLinejoin="round"
          transform={`rotate(${deg} 56 55)`}
        />
      ))}

      {/* 황금빛 꽃술 */}
      <circle
        cx="56"
        cy="55"
        r="9.5"
        fill="#FFE066"
        stroke="#D49200"
        strokeWidth="1.4"
      />
      <circle cx="52.5" cy="52" r="1.4" fill="#B86B00" />
      <circle cx="59.5" cy="52" r="1.4" fill="#B86B00" />
      <circle cx="56" cy="55.5" r="1.5" fill="#B86B00" />
      <circle cx="52.5" cy="58.2" r="1.3" fill="#B86B00" />
      <circle cx="59.5" cy="58.2" r="1.3" fill="#B86B00" />

      {/* 떠 있는 작은 꽃잎 포인트 */}
      <path
        d="M21 28 C25 23, 31 25, 29 31 C27 34, 21 33, 21 28 Z"
        fill="#FF8FB3"
        opacity="0.85"
      />
    </svg>
  );
};

export const HongGildongIllustration: React.FC<{ className?: string }> = ({
  className = "w-26 h-24",
}) => {
  return (
    <svg
      className={className}
      viewBox="0 0 120 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="hong-scene-clip">
          <rect x="4" y="4" width="112" height="104" rx="20" />
        </clipPath>
        <linearGradient id="hong-sky" x1="60" y1="4" x2="60" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6F4F1" />
          <stop offset="100%" stopColor="#C9E5DF" />
        </linearGradient>
      </defs>

      {/* 청자빛 민화 프레임 */}
      <rect
        x="4"
        y="4"
        width="112"
        height="104"
        rx="20"
        fill="url(#hong-sky)"
        stroke="#9FCAC2"
        strokeWidth="1.4"
      />

      <g clipPath="url(#hong-scene-clip)">
        {/* 은은한 구름띠 */}
        <path
          d="M12 24 Q28 18 46 23 T82 20"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* 뒤쪽 청록 산봉우리 */}
        <path
          d="M2 74 C14 44, 26 42, 37 64 C47 38, 61 36, 72 62 C82 40, 95 28, 118 68 L118 108 L2 108 Z"
          fill="#227B91"
          stroke="#D0BA88"
          strokeWidth="1.1"
        />

        {/* 앞쪽 짙은 청남 산 능선 */}
        <path
          d="M-2 82 C12 58, 25 60, 35 76 C48 52, 62 56, 74 78 C86 50, 96 42, 118 76 L118 108 L-2 108 Z"
          fill="#0F5268"
          stroke="#D0BA88"
          strokeWidth="1.1"
        />

        {/* 왼쪽 소나무 가지 */}
        <path
          d="M4 58 Q16 56 26 60"
          stroke="#4F3D2F"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="13" cy="54" rx="8.5" ry="4.2" fill="#2A4D4A" />
        <ellipse cx="23" cy="57" rx="7.5" ry="3.8" fill="#22413E" />

        {/* 오른쪽 봉우리 위에 한 발로 선 홍길동 */}
        <g transform="translate(88, 12)">
          <path d="M4 16 C-6 18, -10 26, -3 30 L6 24 Z" fill="#233245" />
          <path d="M12 16 C20 15, 25 20, 21 26 L11 23 Z" fill="#233245" />
          <path d="M5 14 L12 14 L13 24 L4 24 Z" fill="#F8F5EE" />
          <path
            d="M5 23 L1 19 L5 28"
            stroke="#F8F5EE"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="5" cy="28.5" r="1.4" fill="#1B2430" />
          <path
            d="M10 23 L10 34"
            stroke="#F8F5EE"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="10" cy="34.5" r="1.5" fill="#1B2430" />
          <circle cx="8.5" cy="10.5" r="3.3" fill="#F2D7C4" />
          <path d="M5 9 C6 6.5, 11 6.5, 12 9 Z" fill="#1B2430" />
          <line
            x1="3"
            y1="9"
            x2="14"
            y2="9"
            stroke="#1B2430"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>

        {/* 전통 기와집 */}
        <rect x="8" y="84" width="38" height="24" fill="#A2744B" />
        <rect x="13" y="88" width="12" height="16" fill="#F2E6D2" />
        <rect x="29" y="88" width="12" height="16" fill="#F2E6D2" />
        <line x1="19" y1="88" x2="19" y2="104" stroke="#8C603A" strokeWidth="1" />
        <line x1="13" y1="96" x2="25" y2="96" stroke="#8C603A" strokeWidth="1" />
        <line x1="35" y1="88" x2="35" y2="104" stroke="#8C603A" strokeWidth="1" />
        <line x1="29" y1="96" x2="41" y2="96" stroke="#8C603A" strokeWidth="1" />
        <path
          d="M2 85 Q27 66 52 85 L46 88 L8 88 Z"
          fill="#115E74"
          stroke="#D0BA88"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        <rect x="64" y="79" width="48" height="29" fill="#92663F" />
        <rect x="70" y="84" width="16" height="18" fill="#F2E6D2" />
        <rect x="90" y="84" width="16" height="18" fill="#F2E6D2" />
        <line x1="78" y1="84" x2="78" y2="102" stroke="#7B5330" strokeWidth="1" />
        <line x1="70" y1="93" x2="86" y2="93" stroke="#7B5330" strokeWidth="1" />
        <line x1="98" y1="84" x2="98" y2="102" stroke="#7B5330" strokeWidth="1" />
        <line x1="90" y1="93" x2="106" y2="93" stroke="#7B5330" strokeWidth="1" />
        <path
          d="M57 80 Q88 58 117 80 L110 83 L64 83 Z"
          fill="#0E4E64"
          stroke="#D0BA88"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

export const ThemeTopBand: React.FC<{ theme: ThemeConfig }> = ({ theme }) => {
  if (!theme.topDecor) {
    return null;
  }

  const isDongbaek = theme.topDecor === "scallop";

  if (isDongbaek) {
    return (
      <div
        className="w-full shrink-0 select-none relative border-b overflow-hidden"
        style={{
          background: "linear-gradient(180deg, #FCE7EE 0%, #FFF7F9 100%)",
          borderColor: "#E4BAC8",
        }}
        aria-hidden="true"
      >
        {/* 조선 한옥 처마 느낌의 상단 이중 비단선 */}
        <div
          className="h-[2.5px] w-full"
          style={{
            background:
              "linear-gradient(90deg, rgba(194,37,92,0.22) 0%, rgba(194,37,92,0.65) 50%, rgba(194,37,92,0.22) 100%)",
          }}
        />

        <div className="max-w-5xl mx-auto px-3 sm:px-8 h-9 flex items-center justify-between gap-2">
          {/* 왼쪽 전통 문살(아자살) + 동백 잎새 */}
          <svg
            className="w-20 sm:w-44 h-6 shrink-0"
            viewBox="0 0 180 24"
            fill="none"
          >
            {/* 전통 문창살 모서리 */}
            <path
              d="M2 4 H36 M2 4 V20 M2 12 H22 M12 4 V20"
              stroke="#B84B73"
              strokeWidth="1.25"
              strokeOpacity="0.65"
            />
            <rect
              x="26"
              y="8"
              width="7"
              height="7"
              transform="rotate(45 29.5 11.5)"
              stroke="#C2255C"
              strokeWidth="1.15"
              strokeOpacity="0.55"
            />
            {/* 이어지는 당초 줄기 + 동백 봉오리 */}
            <path
              d="M40 12 Q78 5 118 12 Q146 17 176 12"
              stroke="#3B8757"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <path
              d="M84 9 C90 2, 101 3, 102 10 C95 14, 87 13, 84 9 Z"
              fill="#57A773"
              stroke="#2E6F46"
              strokeWidth="1"
            />
            <circle cx="136" cy="11" r="3.6" fill="#E6497C" stroke="#9E1947" strokeWidth="0.9" />
            <circle cx="136" cy="11" r="1.2" fill="#FFE066" />
          </svg>

          <div
            className="hidden sm:block flex-1 h-[1px]"
            style={{ backgroundColor: "rgba(194, 37, 92, 0.25)" }}
          />

          {/* 중앙 조선 화문(花紋) 원형 틀 속 동백꽃 문장 */}
          <svg
            className="w-36 sm:w-44 h-8 shrink-0"
            viewBox="0 0 180 32"
            fill="none"
          >
            {/* 좌우 당초 구름 매듭 */}
            <path
              d="M8 16 C18 9, 32 9, 40 16 C48 22, 56 22, 63 16"
              stroke="#C2255C"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
            <path
              d="M172 16 C162 9, 148 9, 140 16 C132 22, 124 22, 117 16"
              stroke="#C2255C"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
            {/* 좌우 뻗은 동백 잎 */}
            <path
              d="M66 17 C57 11, 52 15, 56 21 C60 24, 65 21, 66 17 Z"
              fill="#4B9A68"
              stroke="#2E6F46"
              strokeWidth="1"
            />
            <path
              d="M114 17 C123 11, 128 15, 124 21 C120 24, 115 21, 114 17 Z"
              fill="#4B9A68"
              stroke="#2E6F46"
              strokeWidth="1"
            />
            {/* 조선 화문 둥근 배경 */}
            <circle
              cx="90"
              cy="16"
              r="14"
              fill="#FFF8FA"
              stroke="#C2255C"
              strokeWidth="1.3"
            />
            <circle
              cx="90"
              cy="16"
              r="11.5"
              stroke="#E69DB6"
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
            {/* 중앙 다섯 잎 동백꽃 */}
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M90 15.5 C86 11, 86 5.5, 90 4.5 C94 5.5, 94 11, 90 15.5 Z"
                fill="#E6497C"
                stroke="#A61D4C"
                strokeWidth="0.9"
                transform={`rotate(${deg} 90 16)`}
              />
            ))}
            <circle cx="90" cy="16" r="3.2" fill="#FFD43B" stroke="#C78800" strokeWidth="0.9" />
            <circle cx="90" cy="16" r="1.1" fill="#A65E00" />
          </svg>

          <div
            className="hidden sm:block flex-1 h-[1px]"
            style={{ backgroundColor: "rgba(194, 37, 92, 0.25)" }}
          />

          {/* 오른쪽 대칭 전통 문살 + 동백 잎새 */}
          <svg
            className="w-20 sm:w-44 h-6 shrink-0 scale-x-[-1]"
            viewBox="0 0 180 24"
            fill="none"
          >
            <path
              d="M2 4 H36 M2 4 V20 M2 12 H22 M12 4 V20"
              stroke="#B84B73"
              strokeWidth="1.25"
              strokeOpacity="0.65"
            />
            <rect
              x="26"
              y="8"
              width="7"
              height="7"
              transform="rotate(45 29.5 11.5)"
              stroke="#C2255C"
              strokeWidth="1.15"
              strokeOpacity="0.55"
            />
            <path
              d="M40 12 Q78 5 118 12 Q146 17 176 12"
              stroke="#3B8757"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <path
              d="M84 9 C90 2, 101 3, 102 10 C95 14, 87 13, 84 9 Z"
              fill="#57A773"
              stroke="#2E6F46"
              strokeWidth="1"
            />
            <circle cx="136" cy="11" r="3.6" fill="#E6497C" stroke="#9E1947" strokeWidth="0.9" />
            <circle cx="136" cy="11" r="1.2" fill="#FFE066" />
          </svg>
        </div>
      </div>
    );
  }

  // 「홍길동전」 상단: 수묵 산수 + 청자 운문 + 금박 팔각 영웅 문장
  return (
    <div
      className="w-full shrink-0 select-none relative border-b overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #D7ECE8 0%, #EEF7F6 100%)",
        borderColor: "#93C4BC",
      }}
      aria-hidden="true"
    >
      {/* 상단 먹청색·금박 띠 */}
      <div
        className="h-[3px] w-full"
        style={{
          background:
            "linear-gradient(90deg, rgba(15,94,120,0.45) 0%, rgba(184,147,71,0.85) 50%, rgba(15,94,120,0.45) 100%)",
        }}
      />

      <div className="max-w-5xl mx-auto px-3 sm:px-8 h-9 flex items-center justify-between gap-2">
        {/* 왼쪽 조선 뇌문(雷紋) + 비룡 구름·산봉우리 */}
        <svg
          className="w-20 sm:w-48 h-6 shrink-0"
          viewBox="0 0 192 24"
          fill="none"
        >
          {/* 기하학 회문(뇌문) 모서리 */}
          <path
            d="M2 5 H28 V17 H10 V9 H20 V13"
            stroke="#0F5E78"
            strokeWidth="1.4"
            strokeLinecap="square"
          />
          {/* 수묵 산봉우리 실루엣 */}
          <path
            d="M40 22 L62 8 L79 17 L102 6 L124 22 Z"
            fill="#1D6F85"
            fillOpacity="0.22"
            stroke="#0F5E78"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* 힘찬 운문(雲紋) */}
          <path
            d="M116 14 C128 6, 144 6, 152 13 C158 18, 168 18, 174 12 C178 8, 184 9, 188 12"
            stroke="#0F5E78"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="152" cy="12" r="2" fill="#B89347" />
        </svg>

        <div
          className="hidden sm:block flex-1 h-[1.5px]"
          style={{
            background:
              "linear-gradient(90deg, rgba(15,94,120,0.2), rgba(184,147,71,0.7))",
          }}
        />

        {/* 중앙 팔각 호패·검·운문 영웅 문장 */}
        <svg
          className="w-38 sm:w-48 h-8 shrink-0"
          viewBox="0 0 192 32"
          fill="none"
        >
          {/* 좌우 비상하는 구름 날개 */}
          <path
            d="M6 16 C22 8, 40 9, 54 16 L66 16"
            stroke="#0F5E78"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M22 21 C34 17, 46 19, 58 21"
            stroke="#B89347"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M186 16 C170 8, 152 9, 138 16 L126 16"
            stroke="#0F5E78"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M170 21 C158 17, 146 19, 134 21"
            stroke="#B89347"
            strokeWidth="1.3"
            strokeLinecap="round"
          />

          {/* 팔각형 영웅 방패/문장 */}
          <polygon
            points="96,2 108,7 112,16 108,25 96,30 84,25 80,16 84,7"
            fill="#0F5268"
            stroke="#C7A354"
            strokeWidth="1.5"
          />
          <polygon
            points="96,5.5 105,9.5 108,16 105,22.5 96,26.5 87,22.5 84,16 87,9.5"
            fill="#14647D"
            stroke="#E7D4A3"
            strokeWidth="0.9"
          />
          {/* 산봉우리 + 솟아오른 빛줄기/검선 */}
          <path d="M87 21 L96 10 L105 21 Z" fill="#E7D4A3" fillOpacity="0.9" />
          <line x1="96" y1="6" x2="96" y2="24" stroke="#0F5268" strokeWidth="1.3" />
          {/* 붉은 전통 낙관 포인트 */}
          <rect x="93" y="15" width="6" height="6" rx="1" fill="#C93B3B" stroke="#FFF8EB" strokeWidth="0.8" />
        </svg>

        <div
          className="hidden sm:block flex-1 h-[1.5px]"
          style={{
            background:
              "linear-gradient(90deg, rgba(184,147,71,0.7), rgba(15,94,120,0.2))",
          }}
        />

        {/* 오른쪽 대칭 조선 뇌문 + 구름·산봉우리 */}
        <svg
          className="w-20 sm:w-48 h-6 shrink-0 scale-x-[-1]"
          viewBox="0 0 192 24"
          fill="none"
        >
          <path
            d="M2 5 H28 V17 H10 V9 H20 V13"
            stroke="#0F5E78"
            strokeWidth="1.4"
            strokeLinecap="square"
          />
          <path
            d="M40 22 L62 8 L79 17 L102 6 L124 22 Z"
            fill="#1D6F85"
            fillOpacity="0.22"
            stroke="#0F5E78"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path
            d="M116 14 C128 6, 144 6, 152 13 C158 18, 168 18, 174 12 C178 8, 184 9, 188 12"
            stroke="#0F5E78"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="152" cy="12" r="2" fill="#B89347" />
        </svg>
      </div>
    </div>
  );
};
