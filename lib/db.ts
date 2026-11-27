import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/** Server-only Supabase client using the service role key, or null when not configured. */
export function db(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return client;
}

/** Local dev without Supabase shows clearly labeled demo data instead of empty pages. */
export const usingDemoData = () =>
  db() === null && process.env.NODE_ENV !== "production";
