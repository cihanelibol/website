"use client";

import { useEffect, useState } from "react";

const examples = [
  "Lepistes yemi",
  "Akvaryum dış filtre",
  "Canlı akvaryum bitkisi",
  "Su düzenleyici",
  "İlk akvaryum kurulumu",
];

function SearchExamples() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval>;
    function sync() {
      clearInterval(timer);
      if (!motion.matches && !document.hidden) {
        timer = setInterval(() => setStep(n => n + 1), 3600);
      }
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <span className="store-search-hint" aria-hidden="true">
      <span className="store-search-example" key={step}>
        {step > 0 && <span>Örn. {examples[(step - 1) % examples.length]}</span>}
        <span>Örn. {examples[step % examples.length]}</span>
      </span>
      <span className="store-search-static">Ürün<span>, balık türü veya marka</span> arayın</span>
    </span>
  );
}

export default function AnimatedSearchInput() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  return (
    <div className="store-search-field">
      <input
        id="store-search"
        name="q"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={focused ? "Ne arıyorsunuz?" : ""}
      />
      {!value && !focused && <SearchExamples />}
    </div>
  );
}
