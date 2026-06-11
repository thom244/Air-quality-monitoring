import { format } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const METRICS = [
  { key: "temperature", label: "Temperature", unit: "°C", color: "#f97316" },
  { key: "humidity", label: "Humidity", unit: "%", color: "#38bdf8" },
  { key: "pressure", label: "Pressure", unit: "hPa", color: "#a78bfa" },
  { key: "gas", label: "Gas Resistance", unit: "Ω", color: "#22c55e" },
];

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className="font-mono font-semibold text-foreground">
        {payload[0]?.value?.toFixed(2)} {unit}
      </p>
    </div>
  );
}

function MetricChart({ data, metric }) {
  const chartData = data.map((d) => ({
    time: format(new Date(d.received_at), "HH:mm dd/MM"),
    value: d[metric.key],
  }));

  const values = chartData.map((d) => d.value).filter((v) => v != null);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const padding = (max - min) * 0.1 || 1;

  return (
    <div className="bg-muted/40 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="w-2 h-2 rounded-full"
          style={{ background: metric.color, boxShadow: `0 0 6px ${metric.color}` }}
        />
        <span className="text-sm font-medium">{metric.label}</span>
        <span className="text-xs text-muted-foreground ml-auto">{metric.unit}</span>
      </div>
      <ResponsiveContainer width="100%" height={120}>
        <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="time"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }}
            interval="preserveStartEnd"
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[min - padding, max + padding]}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<CustomTooltip unit={metric.unit} />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={metric.color}
            strokeWidth={1.5}
            dot={false}
            activeDot={{ r: 4, fill: metric.color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function HistoryCharts({ history, isLoading }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3">
        {METRICS.map((m) => (
          <div key={m.key} className="bg-muted/40 rounded-xl h-[168px] animate-pulse" />
        ))}
      </div>
    );
  }
  if (!history || history.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-10 text-sm">
        No historical data available for this location.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3">
      {METRICS.map((m) => (
        <MetricChart key={m.key} data={history} metric={m} />
      ))}
    </div>
  );
}