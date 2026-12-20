import Link from "next/link";
import { retailDays } from "@/lib/storage";
import { mergeDays } from "@/lib/retail";
export type Query = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const period = (d: unknown) => (d === "7" ? 7 : d === "1" ? 1 : 30);
export async function counters(days: string[]) {
  try {
    const data = await retailDays(days);
    return {
      traffic: mergeDays(data),
      since: days.find((_, i) => Object.keys(data[i] ?? {}).length > 0),
      offline: false,
    };
  } catch {
    return { traffic: {}, since: undefined, offline: true };
  }
}
export function Range({ days, title }: { days: number; title: string }) {
  return (
    <div className="desk-bar">
      <h2 className="headline">{title}</h2>
      <div className="flex gap-4 text-sm">
        {[1, 7, 30].map((n) => (
          <Link key={n} className={days === n ? "jump underline" : "text-muted"} href={"?gun=" + n}>
            {n === 1 ? "Bugün" : n + " gün"}
          </Link>
        ))}
      </div>
    </div>
  );
}
export function Ranking({ title, items }: { title: string; items: [string, number, string?][] }) {
  const ranked = items
    .slice()
    .sort((a, b) => b[1] - a[1])
    .filter((x) => x[1] > 0)
    .slice(0, 10);
  return (
    <section>
      <h3 className="section-title">{title}</h3>
      {!ranked.length && <p className="note">Bu dönemde kayıt yok.</p>}
      {ranked.map(([name, count, href], i) => (
        <div className="mb-4" key={i}>
          <div className="desk-bar mb-1 text-sm">
            {href ? (
              <Link className="jump" href={href}>
                {name}
              </Link>
            ) : (
              name
            )}
            <strong>{count.toLocaleString("tr-TR")}</strong>
          </div>
          <div className="meter">
            <span style={{ width: (100 * count) / ranked[0][1] + "%" }} />
          </div>
        </div>
      ))}
    </section>
  );
}
