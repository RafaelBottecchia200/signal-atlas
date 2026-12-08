import { scaleLinear, extent } from "d3";
import { colors, type Review } from "./analytics";
export function AtlasMap({
  all,
  rows,
  topic,
  selected,
  pick,
}: {
  all: Review[];
  rows: Review[];
  topic: string;
  selected: string;
  pick: (r: Review) => void;
}) {
  const axis = (key: "x" | "y", range: [number, number]) =>
    scaleLinear()
      .domain(extent(all, (r) => r[key]) as [number, number])
      .range(range);
  const x = axis("x", [42, 658]),
    y = axis("y", [290, 32]);
  return (
    <svg
      viewBox="0 0 700 320"
      className="atlas"
      aria-label="Semantic review map"
    >
      <defs>
        <pattern id="grid" width="35" height="32" patternUnits="userSpaceOnUse">
          <path d="M35 0H0V32" fill="none" stroke="#344059" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="700" height="320" fill="url(#grid)" />
      <path d="M350 0v320 M0 160h700" stroke="#475470" strokeDasharray="4 6" />
      {rows.map((r) => (
        <g
          key={r.id}
          onClick={() => pick(r)}
          style={{ cursor: "pointer" }}
          opacity={topic === "All" || r.topic === topic ? 1 : 0.13}
        >
          <title>
            {r.id} · {r.topic} · {r.rating}/5
          </title>
          <circle
            cx={x(r.x)}
            cy={y(r.y)}
            r="13"
            fill={colors[r.topic]}
            opacity=".12"
          />
          <circle
            cx={x(r.x)}
            cy={y(r.y)}
            r={r.id === selected ? 7 : 4.5}
            stroke={r.id === selected ? "white" : colors[r.topic]}
            strokeWidth="2"
            fill={colors[r.topic]}
          />
        </g>
      ))}
    </svg>
  );
}
