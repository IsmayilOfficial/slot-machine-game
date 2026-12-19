import { useId, useState } from "react";
import { STARTING_BALANCE } from "../storage";

export default function BankrollChart({ points = [], baseline = STARTING_BALANCE }) {
  const uid = useId().replace(/:/g, "");
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const safePoints = Array.isArray(points) && points.length ? points : [baseline];
  const width = 760;
  const height = 220;
  const padLeft = 20;
  const padRight = 92;
  const padTop = 20;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const minVal = Math.min(baseline, ...safePoints);
  const maxVal = Math.max(baseline, ...safePoints);
  const range = Math.max(100, maxVal - minVal);
  const paddedMin = Math.max(0, minVal - range * 0.12);
  const paddedMax = maxVal + range * 0.12;
  const span = Math.max(1, paddedMax - paddedMin);

  const coords = safePoints.map((value, index) => {
    const x = safePoints.length === 1
      ? padLeft + innerW / 2
      : padLeft + (index / (safePoints.length - 1)) * innerW;
    const y = padTop + (1 - (value - paddedMin) / span) * innerH;
    return { x, y, value, index };
  });

  const linePath = coords.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const areaPath = coords.length > 1
    ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + innerH).toFixed(1)} Z`
    : "";

  const baselineY = padTop + (1 - (baseline - paddedMin) / span) * innerH;
  const current = safePoints[safePoints.length - 1];
  const peak = Math.max(...safePoints);
  const low = Math.min(...safePoints);
  const isUp = current >= baseline;
  const activePoint = hoveredIndex !== null ? coords[hoveredIndex] : coords[coords.length - 1];
  const delta = activePoint.value - baseline;

  return (
    <section className="bankroll-panel" aria-label="Bankroll history chart">
      <div className="bankroll-header">
        <div>
          <span className="eyebrow">Balance trend</span>
          <h3>Bankroll over time</h3>
        </div>
        <div className="bankroll-metrics">
          <div>
            <span>Peak</span>
            <strong>{peak.toLocaleString()}</strong>
          </div>
          <div>
            <span>Low</span>
            <strong>{low.toLocaleString()}</strong>
          </div>
          <div>
            <span>{hoveredIndex !== null ? `Point ${activePoint.index}` : "Current"}</span>
            <strong className={delta >= 0 ? "positive-value" : "negative-value"}>
              {activePoint.value.toLocaleString()}
              <small> ({delta >= 0 ? "+" : ""}{delta.toLocaleString()})</small>
            </strong>
          </div>
        </div>
      </div>

      {safePoints.length < 2 ? (
        <div className="bankroll-empty">
          <p>Spin a few rounds to plot your balance trajectory across the session.</p>
        </div>
      ) : (
        <div className="bankroll-chart-wrap" onMouseLeave={() => setHoveredIndex(null)}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="bankroll-svg"
            role="img"
            aria-label={`Line chart of your coin balance across ${safePoints.length} points. Current balance ${current.toLocaleString()} coins.`}
          >
            <defs>
              <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isUp ? "var(--green)" : "var(--coral)"} stopOpacity="0.32" />
                <stop offset="100%" stopColor={isUp ? "var(--green)" : "var(--coral)"} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            <line
              x1={padLeft}
              x2={width - padRight}
              y1={baselineY}
              y2={baselineY}
              className="chart-baseline"
            />
            <text x={width - padRight + 10} y={baselineY + 4} textAnchor="start" className="chart-label">
              Start {baseline.toLocaleString()}
            </text>

            {areaPath && <path d={areaPath} fill={`url(#${uid}-fill)`} />}
            <path d={linePath} className={isUp ? "chart-line up" : "chart-line down"} />

            {coords.map(pt => (
              <rect
                key={pt.index}
                x={Math.max(0, pt.x - innerW / Math.max(2, coords.length * 2))}
                y={0}
                width={Math.max(12, innerW / Math.max(1, coords.length - 1))}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(pt.index)}
                onFocus={() => setHoveredIndex(pt.index)}
              />
            ))}

            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={5.5}
              className={isUp ? "chart-dot up" : "chart-dot down"}
            />
            <text x={padLeft} y={height - 6} className="chart-label">Start</text>
            <text x={width - padRight} y={height - 6} textAnchor="end" className="chart-label">
              Latest ({safePoints.length} pts)
            </text>
          </svg>
        </div>
      )}
    </section>
  );
}
