"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
export default function Live({ ids }: { ids: string[] }) {
  const router = useRouter();
  const last = useRef(ids);
  const sound = useRef<AudioContext | null>(null);
  const [enabled, set] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden || sound.current) router.refresh();
    }, 45000);
    return () => {
      clearInterval(timer);
      void sound.current?.close();
      sound.current = null;
    };
  }, [router]);
  useEffect(() => {
    const ctx = sound.current;
    if (ctx && ids.some((id) => !last.current.includes(id))) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      gain.gain.value = 0.08;
      tone.frequency.value = 660;
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.24);
      if ("Notification" in window && Notification.permission === "granted")
        try {
          new Notification("Gri Akvaryum • Yeni sipariş");
        } catch {
          /* Mobile browsers can require a service worker. */
        }
    }
    last.current = ids;
  }, [ids]);
  return (
    <div className="note">
      45 sn’de bir yenilenir ·{" "}
      <button
        className="jump"
        onClick={() => {
          if (sound.current) {
            void sound.current.close();
            sound.current = null;
            set(false);
            return;
          }
          sound.current = new AudioContext();
          set(true);
          if ("Notification" in window && Notification.permission === "default")
            void Notification.requestPermission();
        }}
      >
        {enabled ? "Uyarıları kapat" : "Sesli uyarı aç"}
      </button>
    </div>
  );
}
