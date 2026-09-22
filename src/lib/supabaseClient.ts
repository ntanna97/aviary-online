"use client";
import { createClient } from "@supabase/supabase-js";

// Anon key only. RLS enforces access; the service-role key never reaches the browser.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { realtime: { params: { eventsPerSecond: 5 } } },
);
