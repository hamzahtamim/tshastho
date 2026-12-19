"use client";
// TeeAlive — premium fluffy Tee as transparent alive video loops.
// Clips were generated from Tee's own character sheet, magenta-keyed to
// alpha WebM, so Tee walks, waves, talks and jumps with real movement
// and the exact plush look from the reference images. PNG fallback for
// browsers without VP9 alpha (Safari).
import { useEffect, useRef, useState } from "react";

export type TeeMode =
  | "idle" | "wave" | "talk" | "walk" | "jump" | "love"
  | "thankyou" | "thinking" | "sleepy" | "emergency" | "pointing" | "helping" | "spin"
  | "dance" | "doctor" | "blood" | "ambulance" | "stretch" | "sit" | "report" | "medicine";

const CLIP: Record<TeeMode, string> = {
  idle: "/tee/tee-alive.webm",
  wave: "/tee/tee-wave.webm",
  talk: "/tee/tee-talk.webm",
  walk: "/tee/tee-walk.webm",
  jump: "/tee/tee-jump.webm",
  love: "/tee/tee-love.webm",
  thankyou: "/tee/tee-thankyou.webm",
  thinking: "/tee/tee-pointing.webm",
  sleepy: "/tee/tee-sit.webm",
  emergency: "/tee/tee-emergency.webm",
  pointing: "/tee/tee-pointing.webm",
  helping: "/tee/tee-report.webm",
  spin: "/tee/tee-spin.webm",
  dance: "/tee/tee-dance.webm",
  doctor: "/tee/tee-doctor.webm",
  blood: "/tee/tee-blood.webm",
  ambulance: "/tee/tee-ambulance.webm",
  stretch: "/tee/tee-stretch.webm",
  sit: "/tee/tee-sit.webm",
  report: "/tee/tee-report.webm",
  medicine: "/tee/tee-medicine.webm",
};
const FALLBACK: Record<TeeMode, string> = {
  idle: "/tee/tee-idle-fast.webp", wave: "/tee/tee-wave-fast.webp", talk: "/tee/tee-talking-fast.webp",
  walk: "/tee/tee-wave-fast.webp", jump: "/tee/tee-jumping-fast.webp", love: "/tee/tee-love-fast.webp",
  thankyou: "/tee/tee-thankyou-fast.webp", thinking: "/tee/tee-thinking-fast.webp",
  sleepy: "/tee/tee-sleepy-fast.webp", emergency: "/tee/tee-emergency-fast.webp",
  pointing: "/tee/tee-pointing-fast.webp", helping: "/tee/tee-helping-fast.webp", spin: "/tee/tee-wave-fast.webp", dance: "/tee/tee-jumping-fast.webp", doctor: "/tee/tee-listening-fast.webp",
  blood: "/tee/tee-love-fast.webp", ambulance: "/tee/tee-emergency-fast.webp", stretch: "/tee/tee-jumping-fast.webp",
  sit: "/tee/tee-sleepy-fast.webp", report: "/tee/tee-report-fast.webp", medicine: "/tee/tee-medicine-fast.webp",
};

// tee-fade: duita layer. Notun animation puro decode hole tobei purono-r upor crossfade hoy.
// Purono bhalluker still (*-fast.webp) ar kokhono dekhano hoy na.
const ALT: Partial<Record<TeeMode, TeeMode>> = {
  wave: "talk", walk: "idle", thankyou: "love", thinking: "pointing", sleepy: "sit",
  helping: "report", spin: "dance", doctor: "talk", ambulance: "emergency",
  blood: "love", medicine: "report",
};
const animOf = (m: TeeMode) => CLIP[m].replace(".webm", ".webp");

export default function TeeAlive({ mode, facing = 1 }: { mode: TeeMode; facing?: number }) {
  const [layers, setLayers] = useState<[string, string]>([FALLBACK[mode], ""]);
  const [front, setFront] = useState(0);
  const frontRef = useRef(0);
  const cur = useRef("");

  useEffect(() => {
    let dead = false;
    const alt = ALT[mode];
    const tries = [animOf(mode), ...(alt ? [animOf(alt)] : []), animOf("idle")];
    const attempt = (i: number) => {
      if (dead || i >= tries.length) return;
      const src = tries[i];
      if (src === cur.current) return;
      const im = new Image();
      im.onload = () => {
        if (dead) return;
        const b = 1 - frontRef.current;
        frontRef.current = b;
        cur.current = src;
        setLayers((l) => (b === 0 ? [src, l[1]] : [l[0], src]));
        setFront(b);
      };
      im.onerror = () => attempt(i + 1);
      im.src = src;
    };
    attempt(0);
    return () => { dead = true; };
  }, [mode]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {[0, 1].map((i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={layers[i] || undefined} alt={i === front ? "Tee" : ""} aria-hidden={i !== front}
          decoding="async" draggable={false} style={{
          position: "absolute", inset: 0, width: "100%", height: "100%",
          objectFit: "contain", objectPosition: "bottom center",
          filter: "drop-shadow(0 14px 14px rgba(0,60,100,.30))",
          transform: `scaleX(${facing})`,
          transition: "opacity .3s ease, transform .35s ease",
          opacity: i === front && layers[i] ? 1 : 0,
          pointerEvents: "none", userSelect: "none",
        }} />
      ))}
    </div>  );
}
