import { aqiColor, aqiLabel } from "@/lib/sensorUtils";

export default function AqiBadge({ score }) {
  const color = aqiColor(score);
  const label = aqiLabel(score);
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: `${color}22`, color, border: `1px solid ${color}55` }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: color, boxShadow: `0 0 6px ${color}` }}
      />
      {label}
    </span>
  );
}