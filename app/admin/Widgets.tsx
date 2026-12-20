import Link from "next/link";
import AppIcon from "@/components/AppIcon";
import type { ReactNode } from "react";

export function Stat({
  icon,
  label,
  value,
  detail,
  href,
}: {
  icon: string;
  label: string;
  value: ReactNode;
  detail: ReactNode;
  href?: string;
}) {
  const content = (
    <>
      <div className="stat-top">
        <span className="disc">
          <AppIcon name={icon} size={22} />
        </span>
        {label}
        {href && (
          <span className="stat-go" aria-hidden>
            ↗
          </span>
        )}
      </div>
      <div className="stat-bottom">
        <strong>{value}</strong>
        <span className="note">{detail}</span>
      </div>
    </>
  );
  return href ? (
    <Link className="stat" href={href}>
      {content}
    </Link>
  ) : (
    <div className="stat">{content}</div>
  );
}
export function Ring({ items, caption }: { items: [string, number, string?][]; caption: string }) {
  const total = items.reduce((sum, x) => sum + x[1], 0);
  const colors = ["#91bf9e", "#e9d9b3", "#bfD5d9", "#b8b4d9"];
  return (
    <div className="ring-grid">
      <div className="donut">
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="46" fill="none" stroke="#eff1ed" strokeWidth="22" />
          {items.map(([name, n], i) => {
            if (!n) return null;
            const length = (100 * n) / total;
            const start = (items.slice(0, i).reduce((sum, x) => sum + x[1], 0) * 100) / total;
            return (
              <circle
                key={name}
                cx="60"
                cy="60"
                r="46"
                pathLength="100"
                stroke={colors[i]}
                strokeWidth="22"
                fill="none"
                transform="rotate(-90 60 60)"
                strokeDasharray={n === total ? "100 0" : Math.max(0.05, length - 0.7) + " 100"}
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        <div>
          <strong>{total}</strong>
          <span>{caption}</span>
        </div>
      </div>
      <div className="ring-key">
        {items.map(([label, n, href], i) => {
          const row = (
            <>
              <i style={{ background: colors[i] }} />
              {label}
              <b>{n}</b>
            </>
          );
          return href ? (
            <Link key={label} href={href}>
              {row}
            </Link>
          ) : (
            <div key={label}>{row}</div>
          );
        })}
      </div>
    </div>
  );
}
