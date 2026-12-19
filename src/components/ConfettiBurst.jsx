const PARTICLES = [
  { x: -135, y: -95, r: -140, c: "#f5c96a", s: 1.0, d: 0 },
  { x: -95, y: -125, r: 95, c: "#65dda9", s: 0.9, d: 30 },
  { x: -55, y: -115, r: -60, c: "#9c83ff", s: 1.1, d: 55 },
  { x: -15, y: -135, r: 170, c: "#ffe38f", s: 0.85, d: 20 },
  { x: 25, y: -130, r: -120, c: "#f5c96a", s: 1.15, d: 45 },
  { x: 65, y: -118, r: 80, c: "#65dda9", s: 0.95, d: 15 },
  { x: 105, y: -122, r: -155, c: "#9c83ff", s: 1.0, d: 40 },
  { x: 140, y: -92, r: 130, c: "#ffe38f", s: 0.9, d: 25 },
  { x: -165, y: -42, r: -95, c: "#65dda9", s: 0.85, d: 60 },
  { x: 165, y: -48, r: 110, c: "#f5c96a", s: 0.9, d: 50 },
  { x: -118, y: -62, r: 160, c: "#ff7a8f", s: 0.8, d: 70 },
  { x: 118, y: -66, r: -110, c: "#ff7a8f", s: 0.85, d: 65 },
  { x: -72, y: -150, r: 210, c: "#f5c96a", s: 0.95, d: 90 },
  { x: 72, y: -152, r: -200, c: "#65dda9", s: 0.95, d: 85 },
  { x: 0, y: -165, r: 190, c: "#ffe38f", s: 1.1, d: 75 },
  { x: -145, y: -10, r: 70, c: "#9c83ff", s: 0.75, d: 80 },
  { x: 145, y: -12, r: -75, c: "#9c83ff", s: 0.75, d: 82 },
  { x: -38, y: -88, r: 120, c: "#ffe38f", s: 0.85, d: 10 },
  { x: 40, y: -84, r: -135, c: "#f5c96a", s: 0.85, d: 12 },
  { x: -85, y: -38, r: -85, c: "#f5c96a", s: 0.8, d: 35 }
];

export default function ConfettiBurst({ tier, burstId }) {
  if (!tier || tier === "none" || tier === "idle" || tier === "spinning") return null;
  const count = tier === "jackpot" ? PARTICLES.length : tier === "three" ? 14 : 8;
  const list = PARTICLES.slice(0, count);

  return (
    <div key={burstId} className={`confetti-layer confetti-${tier}`} aria-hidden="true">
      {list.map((p, i) => (
        <span
          key={i}
          className={tier === "jackpot" && i % 3 === 0 ? "confetti-piece coin" : "confetti-piece"}
          style={{
            "--tx": `${p.x}px`,
            "--ty": `${p.y}px`,
            "--rot": `${p.r}deg`,
            "--scale": p.s,
            "--delay": `${p.d}ms`,
            background: p.c
          }}
        />
      ))}
    </div>
  );
}
