"use client";

import Image from "next/image";
import { useState } from "react";
import AppIcon from "@/components/AppIcon";

export default function ProductPhoto({ src, compact = false }: { src?: string | null; compact?: boolean }) {
  const [failed, setFailed] = useState<string>();
  const size = compact ? 48 : 76;
  return (
    <span className="market-photo" aria-hidden="true">
      {src && src !== failed ? (
        <Image
          key={src}
          src={src}
          alt=""
          width={size}
          height={size}
          unoptimized
          onError={() => setFailed(src)}
        />
      ) : (
        <AppIcon name="package" size={compact ? 18 : 25} />
      )}
    </span>
  );
}
