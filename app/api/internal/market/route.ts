import { syncPetBatch } from "@/lib/teleskop-store";
import { timingSafeEqual } from "node:crypto";
import { refreshMarket } from "@/lib/market-store";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || secret.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const sync = new URL(request.url).searchParams.get("source") === "teleskop";
    return Response.json(sync ? await syncPetBatch() : await refreshMarket(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Market refresh unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
