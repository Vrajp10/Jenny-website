import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import { clientGalleryCreateSchema } from "@/lib/validation/client-gallery";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseAdminClient();
  const [{ data: galleries, error }, { data: photos }, { data: selections }] =
    await Promise.all([
      supabase
        .from("client_galleries")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("client_gallery_photos").select("gallery_id"),
      supabase.from("client_gallery_selections").select("gallery_id"),
    ]);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const photoCounts = new Map<string, number>();
  for (const row of photos ?? []) {
    photoCounts.set(row.gallery_id, (photoCounts.get(row.gallery_id) ?? 0) + 1);
  }

  const selectionCounts = new Map<string, number>();
  for (const row of selections ?? []) {
    selectionCounts.set(
      row.gallery_id,
      (selectionCounts.get(row.gallery_id) ?? 0) + 1
    );
  }

  const enriched = (galleries ?? []).map((g) => ({
    ...g,
    photo_count: photoCounts.get(g.id) ?? 0,
    selection_count: selectionCounts.get(g.id) ?? 0,
  }));

  return NextResponse.json({ ok: true, galleries: enriched });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = clientGalleryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid gallery data." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();

  // Link customer_user_id automatically if the customer already has an account
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", parsed.data.customer_email)
    .maybeSingle();

  const { data: gallery, error } = await supabase
    .from("client_galleries")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      customer_email: parsed.data.customer_email,
      customer_user_id: existingProfile?.id ?? null,
      event_date: parsed.data.event_date ?? null,
      max_selections: parsed.data.max_selections ?? null,
      status: parsed.data.status,
      created_by: auth.profile.id,
    })
    .select("*")
    .single();

  if (error || !gallery) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? "Could not create gallery." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, gallery: { ...gallery, photo_count: 0, selection_count: 0 } },
    { status: 201 }
  );
}
