import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarDays, ChevronDown } from "lucide-react";
import { format } from "date-fns";

const PRESETS = ["1h", "6h", "12h", "24h", "7d"];

export default function TimeRangeSelector({ preset, onPresetChange, customFrom, customTo, onCustomChange }) {
  const [open, setOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState("from"); // "from" | "to"
  const [tempFrom, setTempFrom] = useState(customFrom || null);
  const [tempTo, setTempTo] = useState(customTo || null);

  const handleCustomSelect = (date) => {
    if (pickerStep === "from") {
      setTempFrom(date);
      setPickerStep("to");
    } else {
      const from = tempFrom;
      const to = new Date(date);
      to.setHours(23, 59, 59, 999);
      setTempTo(to);
      onCustomChange(from, to);
      onPresetChange("custom");
      setOpen(false);
      setPickerStep("from");
    }
  };

  const customLabel =
    preset === "custom" && customFrom && customTo
      ? `${format(customFrom, "dd/MM/yy")} – ${format(customTo, "dd/MM/yy")}`
      : "Custom";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mr-1">Period</span>
      {PRESETS.map((p) => (
        <Button
          key={p}
          size="sm"
          variant={preset === p ? "default" : "outline"}
          onClick={() => onPresetChange(p)}
          className={`text-xs font-mono h-8 px-3 ${preset === p ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "hover:bg-muted"}`}
        >
          {p}
        </Button>
      ))}

      <Popover open={open} onOpenChange={(v) => { setOpen(v); setPickerStep("from"); }}>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            variant={preset === "custom" ? "default" : "outline"}
            className={`text-xs h-8 px-3 gap-1.5 ${preset === "custom" ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "hover:bg-muted"}`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            {customLabel}
            <ChevronDown className="w-3 h-3 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3 border-b border-border">
            <p className="text-xs text-muted-foreground">
              {pickerStep === "from" ? "Select start date" : "Select end date"}
            </p>
            {tempFrom && (
              <p className="text-xs font-medium mt-1">
                From: <span className="text-primary">{format(tempFrom, "dd MMM yyyy")}</span>
                {tempTo && <> → To: <span className="text-primary">{format(tempTo, "dd MMM yyyy")}</span></>}
              </p>
            )}
          </div>
          <Calendar
            mode="single"
            selected={pickerStep === "from" ? tempFrom : tempTo}
            onSelect={handleCustomSelect}
            disabled={(date) => date > new Date()}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}