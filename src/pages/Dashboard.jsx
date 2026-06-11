import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSensorData, fetchLatestSensorData } from "@/lib/supabase";
import { deduplicateByLocation, getTimeRange, gasToAqi, formatValue } from "@/lib/sensorUtils";
import TimeRangeSelector from "@/components/dashboard/TimeRangeSelector";
import MapView from "@/components/map/MapView";
import HeatmapView from "@/components/map/HeatmapView";
import PointDetailPanel from "@/components/dashboard/PointDetailPanel";
import MapLegend from "@/components/dashboard/MapLegend";
import SuggestedPresetButton from "@/components/dashboard/SuggestedPresetButton";
import ThreeDView from "@/components/map/ThreeDView";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MapPin, Layers, Activity, Thermometer, Droplets,
  Gauge, Wind, RefreshCw, AlertCircle, Box
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const [preset, setPreset] = useState("6h");
  const [customFrom, setCustomFrom] = useState(null);
  const [customTo, setCustomTo] = useState(null);
  const [viewMode, setViewMode] = useState("points"); // "points" | "heatmap" | "3d"
  const [selectedPoint, setSelectedPoint] = useState(null);

  const { from, to } = useMemo(
    () => getTimeRange(preset, customFrom, customTo),
    [preset, customFrom, customTo]
  );

  const { data: queryResult, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["sensor_data", from.toISOString(), to.toISOString()],
    queryFn: async () => {
      const data = await fetchSensorData({ from, to });
      if (!data || data.length === 0) {
        // No data in interval — fetch latest record to show its timestamp
        const latest = await fetchLatestSensorData(1);
        return { empty: true, latestRecord: latest?.[0] || null, rows: [] };
      }
      return { empty: false, latestRecord: null, rows: data };
    },
    refetchInterval: preset !== "custom" ? 60_000 : false,
    staleTime: 30_000,
  });

  const rawData = queryResult?.rows || [];
  const isEmptyInterval = queryResult?.empty === true;
  const latestRecord = queryResult?.latestRecord || null;

  const points = useMemo(() => {
    if (!rawData) return [];
    return deduplicateByLocation(rawData);
  }, [rawData]);

  // Summary stats
  const stats = useMemo(() => {
    if (!points.length) return null;
    const temps = points.map((p) => p.temperature).filter(Boolean);
    const humids = points.map((p) => p.humidity).filter(Boolean);
    const press = points.map((p) => p.pressure).filter(Boolean);
    return {
      avgTemp: temps.reduce((a, b) => a + b, 0) / temps.length,
      avgHumidity: humids.reduce((a, b) => a + b, 0) / humids.length,
      avgPressure: press.reduce((a, b) => a + b, 0) / press.length,
      pointCount: points.length,
      totalReadings: rawData?.length || 0,
    };
  }, [points, rawData]);

  const handleCustomChange = (f, t) => {
    setCustomFrom(f);
    setCustomTo(t);
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Top bar */}
      <header className="flex-shrink-0 border-b border-border bg-card/80 backdrop-blur px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5 mr-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-none">AirWatch</h1>
            <p className="text-xs text-muted-foreground">Air Quality Monitor</p>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <TimeRangeSelector
            preset={preset}
            onPresetChange={setPreset}
            customFrom={customFrom}
            customTo={customTo}
            onCustomChange={handleCustomChange}
          />
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {/* View toggle */}
          <div className="flex items-center bg-muted rounded-lg p-0.5 gap-0.5">
            <Button
              size="sm"
              variant={viewMode === "points" ? "default" : "ghost"}
              className={`h-7 px-3 text-xs gap-1.5 ${viewMode === "points" ? "" : "hover:bg-background/60"}`}
              onClick={() => setViewMode("points")}
            >
              <MapPin className="w-3 h-3" /> Points
            </Button>
            <Button
              size="sm"
              variant={viewMode === "heatmap" ? "default" : "ghost"}
              className={`h-7 px-3 text-xs gap-1.5 ${viewMode === "heatmap" ? "" : "hover:bg-background/60"}`}
              onClick={() => setViewMode("heatmap")}
            >
              <Layers className="w-3 h-3" /> Heatmap
            </Button>
            <Button
              size="sm"
              variant={viewMode === "3d" ? "default" : "ghost"}
              className={`h-7 px-3 text-xs gap-1.5 ${viewMode === "3d" ? "" : "hover:bg-background/60"}`}
              onClick={() => setViewMode("3d")}
            >
              <Box className="w-3 h-3" /> 3D
            </Button>
          </div>

          {/* Refresh */}
          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      {/* Stats bar */}
      {stats && (
        <div className="flex-shrink-0 border-b border-border bg-card/50 px-4 py-2 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="text-muted-foreground">Locations:</span>
            <span className="font-mono font-semibold">{stats.pointCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Activity className="w-3.5 h-3.5 text-violet-400" />
            <span className="text-muted-foreground">Readings:</span>
            <span className="font-mono font-semibold">{stats.totalReadings.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Thermometer className="w-3.5 h-3.5 text-orange-400" />
            <span className="text-muted-foreground">Avg Temp:</span>
            <span className="font-mono font-semibold">{formatValue(stats.avgTemp)}°C</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-muted-foreground">Avg Humidity:</span>
            <span className="font-mono font-semibold">{formatValue(stats.avgHumidity)}%</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Gauge className="w-3.5 h-3.5 text-violet-400" />
            <span className="text-muted-foreground">Avg Pressure:</span>
            <span className="font-mono font-semibold">{formatValue(stats.avgPressure)} hPa</span>
          </div>
          <div className="ml-auto text-xs text-muted-foreground font-mono">
            {format(from, "dd/MM HH:mm")} → {format(to, "dd/MM HH:mm")}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Map area */}
        <div className="flex-1 relative overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-sm text-muted-foreground">Loading sensor data…</p>
              </div>
            </div>
          )}

          {isError && (
            <div className="absolute inset-0 z-20 flex items-center justify-center">
              <div className="bg-card border border-destructive/30 rounded-xl p-6 max-w-sm text-center shadow-xl">
                <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
                <h3 className="font-semibold mb-1">Failed to load data</h3>
                <p className="text-sm text-muted-foreground mb-4">{error?.message || "Unknown error"}</p>
                <Button onClick={() => refetch()} size="sm">Retry</Button>
              </div>
            </div>
          )}

          {!isLoading && !isError && isEmptyInterval && (
            <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-background/40 backdrop-blur-sm">
              <div className="bg-card border border-border rounded-xl p-6 text-center shadow-xl max-w-sm">
                <MapPin className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-semibold mb-1">No readings for this interval</h3>
                {latestRecord?.received_at && (
                  <>
                    <p className="text-sm text-muted-foreground mb-4">
                      Last reading was{" "}
                      <span className="font-medium text-foreground">
                        {formatDistanceToNow(new Date(latestRecord.received_at), { addSuffix: true })}
                      </span>
                      .
                    </p>
                    <SuggestedPresetButton
                      lastReadingAt={new Date(latestRecord.received_at)}
                      currentPreset={preset}
                      onSwitch={setPreset}
                    />
                  </>
                )}
                {!latestRecord?.received_at && (
                  <p className="text-sm text-muted-foreground">Try selecting a wider time range.</p>
                )}
              </div>
            </div>
          )}

          <div className="h-full p-3">
            {viewMode === "points" && (
              <MapView
                points={points}
                onPointClick={setSelectedPoint}
                selectedPoint={selectedPoint}
              />
            )}
            {viewMode === "heatmap" && <HeatmapView points={points} />}
            {viewMode === "3d" && <ThreeDView points={points} />}
          </div>

          {/* Legend overlay */}
          {viewMode !== "3d" && (
            <div className="absolute bottom-6 left-6 z-[1000]">
              <MapLegend />
            </div>
          )}
          {/* 3D hint */}
          {viewMode === "3d" && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-card/80 backdrop-blur border border-border rounded-full px-4 py-1.5 text-xs text-muted-foreground">
              Drag to rotate · Scroll to zoom · Right-click to pan
            </div>
          )}

          {/* Live indicator */}
          {preset !== "custom" && (
            <div className="absolute top-6 right-6 z-[1000] flex items-center gap-1.5 bg-card/90 border border-border rounded-full px-3 py-1.5 text-xs backdrop-blur shadow">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              Auto-refresh 60s
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selectedPoint && viewMode === "points" && viewMode !== "3d" && (
          <div className="w-80 xl:w-96 flex-shrink-0 overflow-hidden">
            <PointDetailPanel
              point={selectedPoint}
              onClose={() => setSelectedPoint(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}