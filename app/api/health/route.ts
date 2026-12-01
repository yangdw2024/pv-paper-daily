import { NextResponse } from "next/server";
import { getCronStatus, getStats, getTotalCount } from "@/lib/kv";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  const status = (await getCronStatus()) ?? null;
  const stats = (await getStats()) ?? null;
  const total = await getTotalCount();
  return NextResponse.json({
    ok: true,
    now: new Date().toISOString(),
    totalCount: total,
    stats,
    cron: status,
    kv: "local-json",
  });
}
