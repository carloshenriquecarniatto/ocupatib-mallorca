import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Illustrative corridor stops, not an official timetable. Indices are stored in reports.
export const stops: readonly string[] = ["Inca", "Binissalem", "Consell", "Palma"];

export type Level = "available" | "busy" | "full";
export type Report = {
  id: string;
  stop_index: number;
  level: Level;
  created_at: string;
};

let client: SupabaseClient | undefined;
let subscriptionId = 0;

function getClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Missing public Supabase URL or publishable key.");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

export async function readReports(): Promise<Report[]> {
  const { data, error } = await getClient()
    .from("reports")
    .select("id, stop_index, level, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .returns<Report[]>();
  if (error) throw error;
  return data;
}

export async function submitReport(stopIndex: number, level: Level): Promise<void> {
  if (!Number.isInteger(stopIndex) || stopIndex < 0 || stopIndex >= stops.length) {
    throw new RangeError("Invalid stop index.");
  }
  const { error } = await getClient().from("reports").insert({ stop_index: stopIndex, level });
  if (error) throw error;
}

export function subscribeReports(onChange: () => void): () => void {
  const supabase = getClient();
  const channel = supabase
    .channel(`reports-${++subscriptionId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "reports" }, onChange)
    .subscribe((status) => {
      // Refresh after connecting or reconnecting to include any missed inserts.
      if (status === "SUBSCRIBED") onChange();
    });
  return () => { void supabase.removeChannel(channel); };
}
