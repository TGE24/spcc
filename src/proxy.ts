import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

// Only the routes that use a staff session. Public pages don't read the
// session at all (they use the cookie-free client in lib/supabase/public.ts),
// so refreshing it there would only add a Supabase round trip to every
// visitor's page load and stop those pages being cached.
export const config = {
  matcher: ["/admin/:path*", "/login/:path*", "/auth/:path*", "/certificates/:path*"],
};
