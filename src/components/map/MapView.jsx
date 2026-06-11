import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { aqiColor, gasToAqi, formatValue } from "@/lib/sensorUtils";
import AqiBadge from "@/components/dashboard/AqiBadge";

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    const lats = points.map((p) => p.latitude);
    const lons = points.map((p) => p.longitude);
    const bounds = [
      [Math.min(...lats) - 0.001, Math.min(...lons) - 0.001],
      [Math.max(...lats) + 0.001, Math.max(...lons) + 0.001],
    ];
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [points]);
  return null;
}

export default function MapView({ points, onPointClick, selectedPoint }) {
  const center = points.length > 0
    ? [points[0].latitude, points[0].longitude]
    : [45.748848, 21.208676];

  return (
    <MapContainer
      center={center}
      zoom={11}
      style={{ height: "100%", width: "100%" }}
      className="rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />
      {points.map((point) => {
        const aqi = gasToAqi(point.gas);
        const color = aqiColor(aqi);
        const isSelected = selectedPoint && selectedPoint.id === point.id;
        return (
          <CircleMarker
            key={point.id}
            center={[point.latitude, point.longitude]}
            radius={isSelected ? 14 : 9}
            pathOptions={{
              fillColor: color,
              fillOpacity: 1,
              color: "#ffffff",
              weight: isSelected ? 3 : 2,
            }}
            eventHandlers={{ click: () => onPointClick(point) }}
          >
            <Popup className="custom-marker-popup">
              <div className="min-w-[180px]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-muted-foreground">
                    {formatValue(point.latitude, 5)}°, {formatValue(point.longitude, 5)}°
                  </span>
                  <AqiBadge score={aqi} />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">Temp</span>
                    <p className="font-mono font-semibold">{formatValue(point.temperature)}°C</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Humidity</span>
                    <p className="font-mono font-semibold">{formatValue(point.humidity)}%</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Pressure</span>
                    <p className="font-mono font-semibold">{formatValue(point.pressure)} hPa</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Altitude</span>
                    <p className="font-mono font-semibold">{formatValue(point.altitude)} m</p>
                  </div>
                </div>
                <button
                  onClick={() => onPointClick(point)}
                  className="mt-3 w-full text-xs bg-primary/20 hover:bg-primary/30 text-primary rounded-lg py-1.5 font-medium transition-colors"
                >
                  View history →
                </button>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}