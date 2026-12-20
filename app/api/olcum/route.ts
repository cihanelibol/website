import { guardRate, limitedJson, sameOrigin } from "@/lib/security";
import { updateJson } from "@/lib/storage";
import { dayKey, type Traffic } from "@/lib/retail";
export async function POST(request: Request) {
  if (!sameOrigin(request) || request.headers.get("x-analytics-consent") !== "granted")
    return new Response(null, { status: 403 });
  try {
    await guardRate("retail", 100, 60);
  } catch {
    return new Response(null, { status: 429 });
  }
  let keys: unknown;
  try {
    keys = await limitedJson(request);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    !Array.isArray(keys) ||
    !keys.length ||
    keys.length > 80 ||
    !keys.every(
      (k) =>
        typeof k === "string" &&
        /^(?:(?:show|click|view|cart|detail|added|converted):[1-9]\d{0,9}|(?:visit|buyer):(?:Google|Instagram|Facebook|Diğer|Doğrudan)|search|empty)$/.test(
          k,
        ),
    )
  )
    return new Response(null, { status: 400 });
  const now = Date.now();
  const events = [...new Set<string>(keys)];
  if (events.some((k) => k.startsWith("visit:"))) {
    let city = "";
    try {
      if (process.env.VERCEL === "1")
        city = decodeURIComponent(request.headers.get("x-vercel-ip-city") || "").replaceAll("+", " ");
    } catch {}
    events.push(
      "city:" + (/^[\p{L} .'-]{2,45}$/u.test(city) ? city : "Bilinmiyor"),
      "hour:" +
        new Intl.DateTimeFormat("tr-TR", {
          timeZone: "Europe/Istanbul",
          hour: "2-digit",
          hourCycle: "h23",
        }).format(now),
      /Mobile|Android/i.test(request.headers.get("user-agent") || "") ? "device:Mobil" : "device:Masaüstü",
    );
  }
  await updateJson<Traffic, void>("retail-" + dayKey(now) + ".json", {}, (value) => {
    let size = Object.keys(value).length;
    for (const k of events) {
      if (!value[k] && size++ >= 24000) continue;
      value[k] = (value[k] || 0) + 1;
    }
    return { value, result: undefined };
  });
  return new Response(null, { status: 204 });
}
