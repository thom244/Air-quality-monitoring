import { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { gasToAqi, aqiColor } from "@/lib/sensorUtils";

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

function HeatOverlay({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return;

    const canvas = L.canvas();
    const circles = points.map((p) => {
      const aqi = gasToAqi(p.gas);
      const color = aqiColor(aqi);
      return L.circle([p.latitude, p.longitude], {
        radius: 120,
        fillColor: color,
        fillOpacity: 0.35,
        color: color,
        weight: 0,
        renderer: canvas,
      });
    });

    const layer = L.layerGroup(circles).addTo(map);
    return () => map.removeLayer(layer);
  }, [points, map]);

  return null;
}

export default function HeatmapView({ points }) {
  const center = points.length > 0
    ? [points[0].latitude, points[0].longitude]
    : [45.748848, 21.208676];

  return (
    <MapContainer
      center={center}
      zoom={14}
      style={{ height: "100%", width: "100%" }}
      className="rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />
      <HeatOverlay points={points} />
    </MapContainer>
  );
}