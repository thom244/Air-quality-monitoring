const LEGEND = [
  { label: "Excellent", color: "#22c55e", range: "80–100" },
  { label: "Good", color: "#84cc16", range: "60–79" },
  { label: "Moderate", color: "#eab308", range: "40–59" },
  { label: "Poor", color: "#f97316", range: "20–39" },
  { label: "Very Poor", color: "#ef4444", range: "0–19" },
];

export default function MapLegend() {
  return (
    <div className="bg-card/90 backdrop-blur border border-border rounded-xl p-3 shadow-xl">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
        Air Quality
      </p>
      <div className="flex flex-col gap-1.5">
        {LEGEND.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ background: item.color, boxShadow: `0 0 6px ${item.color}88` }}
            />
            <span className="text-xs text-foreground">{item.label}</span>
            <span className="text-xs text-muted-foreground ml-auto font-mono">{item.range}</span>
          </div>
        ))}
      </div>
    </div>
  );
}