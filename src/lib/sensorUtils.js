/**
 * Given an array of sensor readings, return only the latest reading per unique (lat, lon) pair.
 */
export function deduplicateByLocation(readings) {
  const map = new Map();
  for (const r of readings) {
    const key = `${r.latitude},${r.longitude}`;
    if (!map.has(key)) {
      // readings are already sorted desc by received_at, so first = latest
      map.set(key, r);
    }
  }
  return Array.from(map.values());
}

/**
 * Compute an AQI-like score (0–100) based on gas resistance (higher gas = cleaner air).
 * Gas values from BME680 typically range from ~5000 (very poor) to ~500000 (excellent).
 */
export function gasToAqi(gas) {
  if (!gas || gas <= 0) return null;

  // Calibrated to your actual sensor range
  const MIN_GAS = 10000;   // bad air (low resistance)
  const MAX_GAS = 220000;  // clean air (high resistance)

  const clamped = Math.max(MIN_GAS, Math.min(MAX_GAS, gas));

  // 0 = worst, 100 = best
  const score = Math.round((clamped - MIN_GAS) / (MAX_GAS - MIN_GAS) * 100);
  return score;
}

export function aqiCategory(score) {
  if (score >= 80) return { label: 'Good',      color: '#3ec97a' };
  if (score >= 60) return { label: 'Moderate',  color: '#f5c542' };
  if (score >= 40) return { label: 'Poor',      color: '#f07840' };
  if (score >= 20) return { label: 'Unhealthy', color: '#e2445a' };
  return               { label: 'Hazardous',    color: '#9b2335' };
}

export function aqiColor(score) {
  if (score === null) return "#94a3b8";
  if (score >= 80) return "#22c55e"; // excellent - green
  if (score >= 60) return "#84cc16"; // good - lime
  if (score >= 40) return "#eab308"; // moderate - yellow
  if (score >= 20) return "#f97316"; // poor - orange
  return "#ef4444";                  // very poor - red
}

export function aqiLabel(score) {
  if (score === null) return "Unknown";
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Moderate";
  if (score >= 20) return "Poor";
  return "Very Poor";
}

export function formatValue(val, decimals = 1) {
  if (val === null || val === undefined) return "—";
  return Number(val).toFixed(decimals);
}

export function timeRangeLabel(preset) {
  const labels = {
    "1h": "Last 1 hour",
    "6h": "Last 6 hours",
    "12h": "Last 12 hours",
    "24h": "Last 24 hours",
    "7d": "Last 7 days",
    custom: "Custom range",
  };
  return labels[preset] || preset;
}

export function getTimeRange(preset, customFrom, customTo) {
  const now = new Date();
  if (preset === "custom") {
    return { from: customFrom, to: customTo || now };
  }
  const offsets = {
    "1h": 1 * 60 * 60 * 1000,
    "6h": 6 * 60 * 60 * 1000,
    "12h": 12 * 60 * 60 * 1000,
    "24h": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
  };
  return { from: new Date(now.getTime() - offsets[preset]), to: now };
}