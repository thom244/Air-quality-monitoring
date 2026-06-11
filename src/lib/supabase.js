import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://fopjifvmqrqttvaqdofb.supabase.co";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvcGppZnZtcXJxdHR2YXFkb2ZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMjI0OTcsImV4cCI6MjA5NjU5ODQ5N30.Sjm_KgS57LJNmdEXOXAEmzV2hjoZx_iq4X-XnKVkvI0";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export async function fetchSensorData({ from, to }) {
  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .gte("received_at", from.toISOString())
    .lte("received_at", to.toISOString())
    .order("received_at", { ascending: false })
    .limit(100000);

  if (error) throw new Error(`Supabase error: ${error.message}`);
  return data;
}

export async function fetchLatestSensorData(limit = 500) {
  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .order("received_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Supabase error: ${error.message}`);
  return data;
}

export async function fetchAllHistoryForLocation({ lat, lon }) {
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .eq("latitude", lat)
    .eq("longitude", lon)
    .gte("received_at", from.toISOString())
    .order("received_at", { ascending: true })
    .limit(2000);

  if (error) throw new Error(`Supabase error: ${error.message}`);
  return data;
}
