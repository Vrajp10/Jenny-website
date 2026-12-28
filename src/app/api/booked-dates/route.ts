import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { Database } from "@/lib/supabase/database.types";

function cleanEnv(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']|["']$/g, "");
}

/**
 * Returns ONLY booked event date strings (YYYY-MM-DD) via the public RPC.
 * Zero customer details (name, phone, email, notes, IDs) are ever queried or returned.
 */
export async function GET() {
  const supabaseUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const supabaseAnonKey = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ dates: [] });
  }

  try {
    const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const end = new Date();
    end.setFullYear(end.getFullYear() + 2);
    const toDate = end.toISOString().slice(0, 10);

    const { data, error } = await supabase.rpc("get_booked_dates", {
      from_date: today,
      to_date: toDate,
    });

    if (error) {
      console.error("[api/booked-dates] RPC error:", error.message);
      return NextResponse.json({ dates: [] }, { status: 200 });
    }

    const dates = (data ?? [])
      .map((row) => row.event_date)
      .filter((d): d is string => typeof d === "string");

    return NextResponse.json(
      { dates },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("[api/booked-dates] Unexpected error:", err);
    return NextResponse.json({ dates: [] });
  }
}
