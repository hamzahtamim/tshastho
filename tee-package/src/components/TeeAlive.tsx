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

export default function TeeAlive({ mode, facing = 1 }: { mode: TeeMode; facing?: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [useVideo, setUseVideo] = useState(true);
  const [useWebp, setUseWebp] = useState(false);
  const [src, setSrc] = useState(CLIP[mode]);
  const [mounted, setMounted] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    setMounted(true);
    const v = document.createElement("video");
    const ok = v.canPlayType('video/webm; codecs="vp9"') !== "";
    // iPhone/iPad (Safari + Chrome) WebM alpha render kore na, kalo box ashe.
    // Apple device e animated WebP alpha use kori, animation o thake.
    const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isApple) { setUseWebp(true); setUseVideo(false); }
    else if (!ok) setUseVideo(false);
    // Sudhu prothom clip preload, sob eksathe preload korle Tee deri kore ashe.
    const l = document.createElement("link"); l.rel = "preload"; l.as = "video"; l.href = CLIP.wave; document.head.appendChild(l);
  }, []);

  useEffect(() => {
    const next = CLIP[mode];
    if (next !== src) { setVideoReady(false); setSrc(next); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    const v = videoRef.current;
    if (v) { v.load(); v.play().catch(() => {}); }
  }, [src]);

  // Halka chobi (fast.webp) sobsomoy niche thake: page khullei Tee dekha jay,
  // video ready hole tar upore animation fade-in hoy. Bubble age, Tee pore — hobe na.
  const underlay = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={FALLBACK[mode]} alt="Tee" loading="eager" decoding="async" style={{
      position: "absolute", inset: 0, width: "100%", height: "100%",
      objectFit: "contain", objectPosition: "bottom center",
      filter: "drop-shadow(0 14px 14px rgba(0,60,100,.30))",
      transform: `scaleX(${facing})`,
    }} />
  );
  if (!mounted) return <div style={{ position: "relative", width: "100%", height: "100%" }}>{underlay}</div>;
  if (!useVideo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={useWebp ? CLIP[mode].replace(".webm", ".webp") : FALLBACK[mode]} alt="Tee" style={{
        width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom center",
        filter: "drop-shadow(0 14px 14px rgba(0,60,100,.30))",
        transform: `scaleX(${facing})`,
      }} />
    );
  }
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {underlay}
      <video
        ref={videoRef}
        src={src}
        autoPlay muted loop playsInline preload="auto"
        onCanPlay={() => setVideoReady(true)}
        onError={() => setUseVideo(false)}
        style={{
          position: "absolute", inset: 0,
          width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom center",
          filter: "drop-shadow(0 14px 14px rgba(0,60,100,.30))",
          transform: `scaleX(${facing})`,
          pointerEvents: "none",
          opacity: videoReady ? 1 : 0,
          transition: "opacity .25s ease",
        }}
      />
    </div>
  );
}
