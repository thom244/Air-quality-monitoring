import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import { gasToAqi } from "@/lib/sensorUtils";

// Simple canvas-based heatmap using Leaflet's canvas overlay
// We'll use leaflet.heat via CDN-style import, or implement a basic one ourselves

function lerp(a, b, t) { return a + (b - a) * t; }

function aqiToRgb(score) {
  if (score === null) return [148, 163, 184];
  if (score >= 80) return [34, 197, 94];   // green
  if (score >= 60) return [132, 204, 22];  // lime
  if (score >= 40) return [234, 179, 8];   // yellow
  if (score >= 20) return [249, 115, 22];  // orange
  return [239, 68, 68];                    // red
}

export default function HeatmapLayer({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return;

    const canvas = L.canvas();
    const layer = L.layerGroup().addTo(map);

    // Create gradient circles using Canvas renderer
    const heatPoints = points.map((p) => {
      const aqi = gasToAqi(p.gas);
      const [r, g, b] = aqiToRgb(aqi);
      return L.circle([p.latitude, p.longitude], {
        radius: 80,
        fillColor: `rgb(${r},${g},${b})`,
        fillOpacity: 0.45,
        color: `rgb(${r},${g},${b})`,
        weight: 0,
        renderer: canvas,
      });
    });

    heatPoints.forEach((c) => layer.addLayer(c));

    return () => {
      map.removeLayer(layer);
    };
  }, [points, map]);

  return null;
}