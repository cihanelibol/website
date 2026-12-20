"use client";
import { useState } from "react";
import { formatPrice } from "@/lib/product-display";

export default function SalesChart({ data }: { data: [string, number][] }) {
  const [days, setDays] = useState(7);
  const [focus, setFocus] = useState<number | null>(null);
  const entries = data.slice(-days);
  const total = entries.reduce((s, d) => s + d[1], 0);
  const max = Math.max(...entries.map((x) => x[1]), 1);
  const unit = Math.pow(10, Math.floor(Math.log10(max / 4)));
  const step = Math.ceil(max / 4 / unit) * unit;
  const active = focus ?? entries.findLastIndex(([, v]) => v === max);
  const fmt = new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "UTC" });
  return (
    <section className="panel chart">
      <div className="desk-bar">
        <div>
          <h2 className="section-title">Satış raporu</h2>
          <p className="note">{formatPrice(total)} · Kargo dahil ödenen tutar</p>
        </div>
        <select
          aria-label="Satış dönemi"
          className="field"
          value={days}
          onChange={(e) => {
            setDays(+e.target.value);
            setFocus(null);
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Son {n} gün
            </option>
          ))}
        </select>
      </div>
      <div className="plot">
        {[4, 3, 2, 1, 0].map((n) => (
          <div className="tick" key={n} style={{ top: 25 * (4 - n) + "%" }}>
            <span>{formatPrice(n * step)}</span>
          </div>
        ))}
        <div className="bars" onMouseLeave={() => setFocus(null)}>
          {entries.map(([d, v], i) => (
            <button
              type="button"
              key={d}
              className={active === i ? "peak" : ""}
              aria-label={d + " · " + formatPrice(v)}
              onMouseEnter={() => setFocus(i)}
              onFocus={() => setFocus(i)}
              onBlur={() => setFocus(null)}
              onClick={() => setFocus(i)}
            >
              <span className="column" style={{ height: (v ? Math.max(1, (25 * v) / step) : 0) + "%" }}>
                {i === active && (
                  <span className="tip">
                    {formatPrice(v)}
                    <small>
                      {d.slice(8)}.{d.slice(5, 7)}
                    </small>
                  </span>
                )}
              </span>
              <small>
                {days === 7
                  ? fmt.format(new Date(d))
                  : i % Math.ceil(days / 7) === 0
                    ? d.slice(8) + "." + d.slice(5, 7)
                    : ""}
              </small>
            </button>
          ))}
        </div>
        {total === 0 && focus === null && <span className="chart-empty">Bu dönemde henüz satış yok.</span>}
      </div>
    </section>
  );
}
