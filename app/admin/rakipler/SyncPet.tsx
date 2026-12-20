"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { runCatalogBatch } from "./actions";

export default function SyncPet({ started }: { started: boolean }) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const stop = useRef(false);
  const router = useRouter();
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  async function sync() {
    stop.current = false;
    setRunning(true);
    setMessage("Teleskop Pet okunuyor…");
    try {
      while (!stop.current) {
        const result = await runCatalogBatch();
        setMessage(result.products + " ürün okundu.");
        if (result.complete) break;
      }
    } catch {
      setMessage("Tarama durdu. Kaydedilen ürünler korunuyor.");
    } finally {
      setRunning(false);
      router.refresh();
    }
  }
  return (
    <div className="desk-bar">
      <span role="status" className="note">
        {message}
      </span>
      <button
        className="jump"
        onClick={() => {
          if (running) {
            stop.current = true;
            setMessage("Bu gruptan sonra duracak.");
          } else void sync();
        }}
      >
        {running ? "Taramayı durdur" : started ? "Taramaya devam et" : "Kataloğu tara"}
      </button>
    </div>
  );
}
