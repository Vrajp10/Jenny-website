import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/supabase/auth";

export async function GET() {
  const profile = await getCurrentProfile();
  return NextResponse.json(
    { user: profile },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
