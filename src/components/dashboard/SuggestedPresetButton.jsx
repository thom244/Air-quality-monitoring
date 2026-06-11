import { Button } from "@/components/ui/button";

const PRESETS = ["1h", "6h", "12h", "24h", "7d"];
const PRESET_MS = {
  "1h": 1 * 60 * 60 * 1000,
  "6h": 6 * 60 * 60 * 1000,
  "12h": 12 * 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
};

export default function SuggestedPresetButton({ lastReadingAt, currentPreset, onSwitch }) {
  const ageMs = Date.now() - lastReadingAt.getTime();

  // Find the smallest preset that would contain the last reading
  const suggested = PRESETS.find((p) => PRESET_MS[p] > ageMs && p !== currentPreset);

  if (!suggested) return null;

  return (
    <Button size="sm" onClick={() => onSwitch(suggested)}>
      Switch to {suggested} view
    </Button>
  );
}