// Cookie-free Supabase client for public pages (home, about, events, …).
//
// The cookie-based server client (./server.ts) reads the visitor's session
// cookies, which makes Next render a page on every request. Public pages
// only read publicly readable rows (RLS *_public_read), so they don't need
// a session. Without cookies, those pages can be cached and served
// instantly, refreshed in the background (`export const revalidate`) and
// straight away whenever staff save a change (revalidatePath in the admin
// actions).
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function createPublicClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
