"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ProductShelf.module.css";

export default function ProductShelf({ title, href, children, id }: {
  title: string; href: string; children: ReactNode; id: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current!;
    function update() {
      const start = el.scrollLeft < 2;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update);
    update();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [children]);

  function move(direction: number) {
    const el = track.current!;
    el.scrollBy({ left: direction * (el.clientWidth + parseFloat(getComputedStyle(el).columnGap)) });
  }

  return (
    <section aria-labelledby={id} className={styles.shelf}>
      <div className={styles.heading}>
        <h2 id={id}>{title}</h2>
        <Link href={href} aria-label={id === "vitrin" ? "Tüm ürünler" : title + " kategorisinin tümünü gör"}>
          {id === "vitrin" ? "Tüm ürünler" : "Tümü"} <span aria-hidden="true">→</span>
        </Link>
        {!(edges.start && edges.end) && (
          <div className={styles.controls}>
            <button type="button" disabled={edges.start} aria-label={title + " önceki ürünler"} onClick={() => move(-1)}>‹</button>
            <button type="button" disabled={edges.end} aria-label={title + " sonraki ürünler"} onClick={() => move(1)}>›</button>
          </div>
        )}
      </div>
      <div className={styles.track} ref={track}>{children}</div>
    </section>
  );
}
