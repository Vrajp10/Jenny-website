import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/auth/logout] Sign out failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not sign out right now." },
      { status: 500 }
    );
  }
}
