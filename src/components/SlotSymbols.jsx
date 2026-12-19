import { useId } from "react";
import { SYMBOL_NAMES } from "../gameLogic";

function CherryArt({ uid }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-cl`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ff6b7a" />
          <stop offset="48%" stopColor="#dc1f3f" />
          <stop offset="100%" stopColor="#890c23" />
        </radialGradient>
        <radialGradient id={`${uid}-cr`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ff7585" />
          <stop offset="50%" stopColor="#e12344" />
          <stop offset="100%" stopColor="#920d26" />
        </radialGradient>
        <linearGradient id={`${uid}-leaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#72e095" />
          <stop offset="100%" stopColor="#1b8a4b" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="84" rx="28" ry="6" fill="#23121a" opacity="0.16" />
      <path
        d="M36 47 C38 30, 48 18, 56 14"
        fill="none"
        stroke="#4f7c38"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M64 52 C64 34, 60 22, 56 14"
        fill="none"
        stroke="#3e642b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M55 15 C42 7, 26 12, 23 24 C34 29, 49 25, 55 15 Z"
        fill={`url(#${uid}-leaf)`}
        stroke="#166939"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M27 23 C36 21, 46 18, 53 16" fill="none" stroke="#9cf5b8" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <circle cx="34" cy="63" r="19" fill={`url(#${uid}-cl)`} stroke="#6d081a" strokeWidth="1.6" />
      <circle cx="63" cy="67" r="18" fill={`url(#${uid}-cr)`} stroke="#6d081a" strokeWidth="1.6" />
      <ellipse cx="27" cy="55" rx="6" ry="3.5" transform="rotate(-28 27 55)" fill="#fff" opacity="0.58" />
      <ellipse cx="56.5" cy="59" rx="5.5" ry="3.2" transform="rotate(-28 56.5 59)" fill="#fff" opacity="0.56" />
      <circle cx="31.5" cy="61" r="1.8" fill="#fff" opacity="0.45" />
      <circle cx="60.5" cy="65" r="1.6" fill="#fff" opacity="0.45" />
    </>
  );
}

function LemonArt({ uid }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-lem`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fff48f" />
          <stop offset="48%" stopColor="#ffd32a" />
          <stop offset="88%" stopColor="#e5a000" />
          <stop offset="100%" stopColor="#be7c00" />
        </radialGradient>
        <linearGradient id={`${uid}-lleaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#77e396" />
          <stop offset="100%" stopColor="#1e8e4f" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="83" rx="30" ry="6" fill="#3a2800" opacity="0.16" />
      <path
        d="M66 26 C72 13, 86 11, 90 19 C83 28, 72 30, 66 26 Z"
        fill={`url(#${uid}-lleaf)`}
        stroke="#156b3a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M22 68 C10 58, 12 42, 24 30 C35 19, 54 15, 67 22 C73 25, 78 24, 81 28 C85 33, 83 41, 79 47 C74 63, 59 76, 42 78 C32 79, 26 75, 22 68 Z"
        fill={`url(#${uid}-lem)`}
        stroke="#9f6700"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M24 36 C34 26, 51 22, 62 27"
        fill="none"
        stroke="#fffbe0"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx="52" cy="54" r="1.4" fill="#c78800" opacity="0.45" />
      <circle cx="43" cy="60" r="1.2" fill="#c78800" opacity="0.4" />
      <circle cx="60" cy="48" r="1.2" fill="#c78800" opacity="0.4" />
      <circle cx="35" cy="50" r="1.3" fill="#c78800" opacity="0.35" />
      <circle cx="49" cy="42" r="1.2" fill="#c78800" opacity="0.3" />
    </>
  );
}

function BellArt({ uid }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-bell`} x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor="#b87b16" />
          <stop offset="28%" stopColor="#ffe896" />
          <stop offset="48%" stopColor="#f5be3d" />
          <stop offset="76%" stopColor="#d18b1c" />
          <stop offset="100%" stopColor="#8c5409" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6c4107" />
          <stop offset="100%" stopColor="#2f1a02" />
        </linearGradient>
        <radialGradient id={`${uid}-clap`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff0b3" />
          <stop offset="60%" stopColor="#d99220" />
          <stop offset="100%" stopColor="#7a4805" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="86" rx="28" ry="5.5" fill="#2d1c05" opacity="0.18" />
      <circle cx="50" cy="17" r="7" fill="none" stroke="#c88922" strokeWidth="4.2" />
      <circle cx="50" cy="17" r="7" fill="none" stroke="#ffe792" strokeWidth="1.4" opacity="0.7" />
      <circle cx="50" cy="79" r="9.5" fill={`url(#${uid}-clap)`} stroke="#6f4306" strokeWidth="1.5" />
      <path
        d="M50 21 C34 21, 26 34, 24 53 C23 63, 18 68, 15 72 C13 74, 15 77, 19 77 L81 77 C85 77, 87 74, 85 72 C82 68, 77 63, 76 53 C74 34, 66 21, 50 21 Z"
        fill={`url(#${uid}-bell)`}
        stroke="#734507"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M36 29 C32 37, 30 48, 29 59"
        fill="none"
        stroke="#fff9d8"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <rect x="19" y="68" width="62" height="5" rx="2.5" fill={`url(#${uid}-rim)`} opacity="0.35" />
      <path d="M17 73 L83 73" stroke="#fff0b0" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
    </>
  );
}

function SevenArt({ uid }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-sev`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff5f70" />
          <stop offset="45%" stopColor="#dc1f39" />
          <stop offset="100%" stopColor="#8d0c21" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="52%" stopColor="#eab037" />
          <stop offset="100%" stopColor="#9c6509" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="86" rx="25" ry="5" fill="#3a0a13" opacity="0.18" />
      <path
        d="M21 18 L79 18 L79 31 L48 82 L31 82 L59 34 L21 34 Z"
        fill={`url(#${uid}-gold)`}
        stroke="#6d4305"
        strokeWidth="2.2"
        strokeLinejoin="round"
        transform="translate(2, 2)"
      />
      <path
        d="M19 16 L77 16 L77 29 L46 80 L29 80 L57 32 L19 32 Z"
        fill={`url(#${uid}-sev)`}
        stroke={`url(#${uid}-gold)`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 22 L70 22"
        fill="none"
        stroke="#ffc4cc"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M64 29 L38 74"
        fill="none"
        stroke="#ff9da8"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.4"
      />
      <circle cx="24" cy="24" r="2.2" fill="#fff6cc" />
      <circle cx="72" cy="24" r="2.2" fill="#fff6cc" />
    </>
  );
}

export default function SlotSymbol({ symbol, size = "reel", decorative = false }) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const label = SYMBOL_NAMES[symbol] || symbol;

  return (
    <svg
      viewBox="0 0 100 100"
      className={`slot-symbol slot-symbol-${size}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
      focusable="false"
    >
      {symbol === "🍒" && <CherryArt uid={uid} />}
      {symbol === "🍋" && <LemonArt uid={uid} />}
      {symbol === "🔔" && <BellArt uid={uid} />}
      {symbol === "7️⃣" && <SevenArt uid={uid} />}
    </svg>
  );
}
