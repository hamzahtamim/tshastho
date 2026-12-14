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
  idle: "/tee/tee-idle.png", wave: "/tee/tee-wave.png", talk: "/tee/tee-talking.png",
  walk: "/tee/tee-wave.png", jump: "/tee/tee-jumping.png", love: "/tee/tee-love.png",
  thankyou: "/tee/tee-thankyou.png", thinking: "/tee/tee-thinking.png",
  sleepy: "/tee/tee-sleepy.png", emergency: "/tee/tee-emergency.png",
  pointing: "/tee/tee-pointing.png", helping: "/tee/tee-helping.png", spin: "/tee/tee-wave.png", dance: "/tee/tee-jumping.png", doctor: "/tee/tee-listening.png",
  blood: "/tee/tee-love.png", ambulance: "/tee/tee-emergency.png", stretch: "/tee/tee-jumping.png",
  sit: "/tee/tee-sleepy.png", report: "/tee/tee-report.png", medicine: "/tee/tee-medicine.png",
};

export default function TeeAlive({ mode, facing = 1 }: { mode: TeeMode; facing?: number }) {
  // tee-smooth: duita video; notun clip toiri hole tobei bodlay
  const refs = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const [clips, setClips] = useState<string[]>([CLIP[mode], ""]);
  const [front, setFront] = useState(0);
  const [useVideo, setUseVideo] = useState(true);
  const [mounted, setMounted] = useState(false);
  const wanted = useRef(CLIP[mode]);
  wanted.current = CLIP[mode];

  useEffect(() => {
    setMounted(true);
    const v = document.createElement("video");
    if (v.canPlayType('video/webm; codecs="vp9"') === "") setUseVideo(false);
  }, []);

  const show = (i: number) => {
    const v = refs[i].current;
    if (!v || v.getAttribute("src") !== wanted.current) return;
    v.currentTime = 0;
    const done = () => { if (v.getAttribute("src") === wanted.current) setFront(i); };
    v.play().then(done, done);
  };

  useEffect(() => {
    const next = CLIP[mode];
    if (clips[front] === next) return;
    const back = 1 - front;
    if (clips[back] !== next) setClips((c) => c.map((x, i) => (i === back ? next : x)));
    else if ((refs[back].current?.readyState ?? 0) >= 3) show(back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, front]);

  useEffect(() => {
    refs[front].current?.play().catch(() => {});
    const t = setTimeout(() => refs[1 - front].current?.pause(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front, mounted]);

  const look: React.CSSProperties = {
    width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom center",
    filter: "drop-shadow(0 14px 14px rgba(0,60,100,.30))",
    transform: `scaleX(${facing})`,
  };

  if (!mounted) return <div style={{ width: "100%", height: "100%" }} />;
  if (!useVideo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={FALLBACK[mode]} alt="Tee" style={look} />;
  }
  return (
    <span style={{ position: "relative", display: "block", width: "100%", height: "100%", zIndex: 0 }}>
      {clips.map((clip, i) => (
        <video
          key={i}
          ref={refs[i]}
          src={clip || undefined}
          muted loop playsInline preload="auto"
          onCanPlay={() => { if (i !== front) show(i); }}
          onError={() => { if (clip) setUseVideo(false); }}
          style={{
            ...look, position: "absolute", inset: 0, pointerEvents: "none",
            zIndex: i === front ? 2 : 1,
            opacity: i === front ? 1 : 0,
            transition: i === front ? "opacity .2s linear" : "opacity 0s linear .2s",
          }}
        />
      ))}
    </span>
  );
}
