import { discoverOffers } from "@/lib/market-discovery";
import { syncPetBatch } from "@/lib/teleskop-store";
import { timingSafeEqual } from "node:crypto";
import { refreshMarket, refreshOffers } from "@/lib/market-store";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (
    !secret ||
    secret.length < 32 ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const source = new URL(request.url).searchParams.get("source");
    return Response.json(
      source === "discover"
        ? await discoverOffers()
        : source === "teleskop"
          ? await syncPetBatch()
          : source === "offers"
            ? await refreshOffers()
            : await refreshMarket(),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json(
      { error: "Market refresh unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
