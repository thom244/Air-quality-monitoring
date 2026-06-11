import { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { gasToAqi, aqiColor } from "@/lib/sensorUtils";

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return { r: 148, g: 163, b: 184 };
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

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

    const lats = points.map((p) => p.latitude);
    const lons = points.map((p) => p.longitude);
    const south = Math.min(...lats) - 0.003;
    const north = Math.max(...lats) + 0.003;
    const west = Math.min(...lons) - 0.003;
    const east = Math.max(...lons) + 0.003;

    const W = 800;
    const H = Math.round(W * ((north - south) / (east - west)));

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const toX = (lon) => ((lon - west) / (east - west)) * W;
    const toY = (lat) => ((north - lat) / (north - south)) * H;

    const RADIUS = Math.max(50, Math.min(W, H) * 0.08);

    ctx.globalCompositeOperation = "lighter";

    points.forEach((p) => {
      const aqi = gasToAqi(p.gas);
      const { r, g, b } = hexToRgb(aqiColor(aqi));
      const x = toX(p.longitude);
      const y = toY(p.latitude);
      const intensity = Math.max(0.7, (aqi || 50) / 100);

      const grad = ctx.createRadialGradient(x, y, 0, x, y, RADIUS);
      grad.addColorStop(0, `rgba(${r},${g},${b},${intensity})`);
      grad.addColorStop(0.25, `rgba(${r},${g},${b},${intensity * 0.75})`);
      grad.addColorStop(0.5, `rgba(${r},${g},${b},${intensity * 0.35})`);
      grad.addColorStop(0.75, `rgba(${r},${g},${b},${intensity * 0.1})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2);
    });

    const bounds = L.latLngBounds([south, west], [north, east]);
    const overlay = L.imageOverlay(canvas.toDataURL(), bounds, {
      opacity: 0.85,
      interactive: false,
    }).addTo(map);

    return () => {
      map.removeLayer(overlay);
    };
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
