import * as React from "react";

export function TrendChart({
  points,
}: {
  points: Array<{ label: string; value: number }>;
}) {
  if (points.length === 0) {
    return (
      <p className="text-sm text-[var(--foreground-muted)]">
        No scores recorded yet to chart progress.
      </p>
    );
  }

  const width = 480;
  const height = 160;
  const pad = 24;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? pad + innerW / 2
        : pad + (idx / (points.length - 1)) * innerW;
    const clamped = Math.max(0, Math.min(100, p.value));
    const y = pad + innerH - (clamped / 100) * innerH;
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40"
        role="img"
        aria-label="Term score trend"
      >
        {/* Grid lines at 0%, 50%, 100% */}
        {[0, 50, 100].map((val) => {
          const y = pad + innerH - (val / 100) * innerH;
          return (
            <g key={val}>
              <line
                x1={pad}
                y1={y}
                x2={width - pad}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={4}
                y={y + 4}
                fontSize="10"
                fill="var(--foreground-subtle)"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {coords.length > 1 ? (
          <polyline
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            points={polyline}
          />
        ) : null}

        {coords.map((c, idx) => (
          <circle
            key={idx}
            cx={c.x}
            cy={c.y}
            r="4"
            fill="var(--primary)"
          />
        ))}
      </svg>
    </div>
  );
}
