import { useEffect, useState } from "react";
import { fetchAllHistoryForLocation } from "@/lib/supabase";
import { gasToAqi, formatValue } from "@/lib/sensorUtils";
import AqiBadge from "@/components/dashboard/AqiBadge";
import HistoryCharts from "@/components/charts/HistoryCharts";
import { format } from "date-fns";
import { X, MapPin, Thermometer, Droplets, Gauge, Wind, Mountain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function PointDetailPanel({ point, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!point) return;
    setLoading(true);
    fetchAllHistoryForLocation({ lat: point.latitude, lon: point.longitude })
      .then(setHistory)
      .finally(() => setLoading(false));
  }, [point]);

  if (!point) return null;

  const aqi = gasToAqi(point.gas);

  return (
    <div className="flex flex-col h-full bg-card border-l border-border">
      {/* Header */}
      <div className="flex items-start justify-between p-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Location Detail</span>
          </div>
          <p className="text-xs font-mono text-muted-foreground">
            {formatValue(point.latitude, 6)}°N, {formatValue(point.longitude, 6)}°E
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Last reading: {format(new Date(point.received_at), "dd MMM yyyy, HH:mm")}
          </p>
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} className="h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* AQI Badge */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Air Quality Index</span>
            <AqiBadge score={aqi} />
          </div>

          {/* Latest readings grid */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: Thermometer, label: "Temperature", value: formatValue(point.temperature), unit: "°C", color: "text-orange-400" },
              { icon: Droplets, label: "Humidity", value: formatValue(point.humidity), unit: "%", color: "text-sky-400" },
              { icon: Gauge, label: "Pressure", value: formatValue(point.pressure), unit: "hPa", color: "text-violet-400" },
              { icon: Mountain, label: "Altitude", value: formatValue(point.altitude), unit: "m", color: "text-emerald-400" },
              { icon: Wind, label: "Gas Resistance", value: point.gas ? point.gas.toLocaleString() : "—", unit: "Ω", color: "text-green-400" },
            ].map(({ icon: Icon, label, value, unit, color }) => (
              <div key={label} className="bg-muted/50 rounded-xl p-3">
                <div className={`${color} mb-1`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-mono font-semibold text-sm">
                  {value}<span className="text-xs text-muted-foreground ml-0.5">{unit}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="border-t border-border pt-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              History — Last 7 days
            </p>
            <HistoryCharts history={history} isLoading={loading} />
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}