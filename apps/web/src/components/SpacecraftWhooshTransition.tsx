"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";

export type SpacecraftWhooshDirection = "left-to-right" | "right-to-left";

export type SpacecraftWhooshTransitionProps = {
  /** Increment this value to play the transition. Keep the component mounted while scenes change. */
  trigger: number;
  direction?: SpacecraftWhooshDirection;
  duration?: number;
  /** Called around the visual midpoint; use this to swap the underlying scene. */
  onMidpoint?: () => void;
  onComplete?: () => void;
  zIndex?: number;
};

/**
 * Lightweight, reusable DOM/SVG spacecraft fly-by.
 * It deliberately has no opaque background, so it never creates a black fade.
 * Mount it in the persistent parent that owns scene changes, not inside a scene
 * component that will be unmounted during navigation.
 */
export default function SpacecraftWhooshTransition({
  trigger,
  direction = "left-to-right",
  duration = 1.05,
  onMidpoint,
  onComplete,
  zIndex = 100,
}: SpacecraftWhooshTransitionProps) {
  const instanceId = useId().replace(/:/g, "");
  const hullGradientId = `zekko-whoosh-hull-${instanceId}`;
  const glassGradientId = `zekko-whoosh-glass-${instanceId}`;
  const glowFilterId = `zekko-whoosh-glow-${instanceId}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const shipRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onMidpoint, onComplete });
  callbacksRef.current = { onMidpoint, onComplete };

  useEffect(() => {
    if (trigger <= 0 || !rootRef.current || !shipRef.current || !trailRef.current || !glowRef.current || !flashRef.current) {
      return;
    }

    const root = rootRef.current;
    const ship = shipRef.current;
    const trail = trailRef.current;
    const glow = glowRef.current;
    const flash = flashRef.current;
    const ring = ringRef.current;
    const reversed = direction === "right-to-left";
    const sign = reversed ? -1 : 1;
    const width = window.innerWidth;
    const travel = width + Math.min(900, width * 0.72);
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const playDuration = reducedMotion ? Math.min(0.32, duration * 0.35) : duration;

    gsap.set(root, { autoAlpha: 1 });
    gsap.set(ship, {
      xPercent: -50,
      yPercent: -50,
      x: reducedMotion ? 0 : sign * -travel * 0.5,
      y: reducedMotion ? 0 : 12,
      scale: reducedMotion ? 0.92 : 0.78,
      rotation: reversed ? -1.8 : 1.8,
      filter: "blur(1.5px) drop-shadow(0 0 18px rgba(255,107,103,.48))",
    });
    gsap.set(trail, { scaleX: 0.35, transformOrigin: reversed ? "right center" : "left center", autoAlpha: 0 });
    gsap.set(glow, { scale: 0.65, autoAlpha: 0 });
    gsap.set(flash, { autoAlpha: 0 });
    if (ring) gsap.set(ring, { scale: 0.2, autoAlpha: 0 });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(root, { autoAlpha: 0 });
        callbacksRef.current.onComplete?.();
      },
    });

    if (reducedMotion) {
      tl.to(glow, { autoAlpha: 0.7, scale: 1, duration: playDuration * 0.45, ease: "power2.out" })
        .call(() => callbacksRef.current.onMidpoint?.())
        .to([glow, ship], { autoAlpha: 0, duration: playDuration * 0.55, ease: "power2.in" });
    } else {
      tl.to(trail, { autoAlpha: 1, scaleX: 1, duration: 0.18, ease: "power2.out" }, 0)
        .to(glow, { autoAlpha: 0.85, scale: 1.15, duration: 0.2, ease: "power2.out" }, 0.02)
        .to(ship, {
          x: sign * travel * 0.5,
          y: -8,
          scale: 1.08,
          rotation: reversed ? 0.7 : -0.7,
          filter: "blur(0px) drop-shadow(0 0 28px rgba(255,107,103,.72))",
          duration: playDuration,
          ease: "power3.in",
        }, 0)
        .to(glow, { autoAlpha: 0.28, scale: 1.65, duration: 0.28, ease: "power2.in" }, playDuration * 0.55)
        .to(trail, { autoAlpha: 0, scaleX: 0.52, duration: 0.32, ease: "power2.in" }, playDuration * 0.62)
        .to(flash, { autoAlpha: 0.55, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, playDuration * 0.42)
        .to(ring, { scale: 2.8, autoAlpha: 0.75, duration: 0.22, ease: "power2.out" }, playDuration * 0.42)
        .to(ring, { autoAlpha: 0, duration: 0.24, ease: "power2.in" }, playDuration * 0.58)
        .call(() => callbacksRef.current.onMidpoint?.(), [], playDuration * 0.5)
        .to(root, { autoAlpha: 0, duration: 0.16, ease: "power1.out" }, playDuration * 0.86);
    }

    return () => {
      tl.kill();
      gsap.killTweensOf([root, ship, trail, glow, flash, ring]);
    };
  }, [trigger, direction, duration]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex,
        overflow: "hidden",
        pointerEvents: "none",
        visibility: "hidden",
        opacity: 0,
        isolation: "isolate",
      }}
    >
      <div
        ref={glowRef}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "min(78vw, 980px)",
          height: "min(32vw, 360px)",
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(255,107,103,.25) 0%, rgba(231,122,121,.12) 34%, rgba(231,203,168,.05) 55%, transparent 72%)",
          filter: "blur(24px)",
          mixBlendMode: "screen",
        }}
      />
      <div
        ref={trailRef}
        style={{
          position: "absolute",
          left: "-8vw",
          top: "50%",
          width: "116vw",
          height: "2px",
          transform: "translateY(-50%)",
          background: "linear-gradient(90deg, transparent 0%, rgba(231,203,168,.08) 24%, rgba(255,107,103,.75) 48%, rgba(242,237,232,.5) 63%, transparent 100%)",
          boxShadow: "0 0 16px rgba(255,107,103,.55), 0 0 42px rgba(255,107,103,.22)",
        }}
      >
        <span style={{ position: "absolute", top: -28, left: "8%", width: "84%", height: 1, background: "linear-gradient(90deg, transparent, rgba(242,237,232,.54), transparent)" }} />
        <span style={{ position: "absolute", top: 23, left: "18%", width: "72%", height: 1, background: "linear-gradient(90deg, transparent, rgba(255,107,103,.56), transparent)" }} />
        <span style={{ position: "absolute", top: -62, left: "35%", width: "54%", height: 1, background: "linear-gradient(90deg, transparent, rgba(231,203,168,.35), transparent)" }} />
        <span style={{ position: "absolute", top: 52, left: "12%", width: "68%", height: 1.5, background: "linear-gradient(90deg, transparent, rgba(231,203,168,.45), transparent)" }} />
        <span style={{ position: "absolute", top: -92, left: "22%", width: "48%", height: 1, background: "linear-gradient(90deg, transparent, rgba(255,107,103,.4), transparent)" }} />
      </div>
      <div
        ref={ringRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "min(36vw, 340px)",
          height: "min(36vw, 340px)",
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          border: "2px solid rgba(255,107,103,.7)",
          boxShadow: "0 0 36px rgba(255,107,103,.45), inset 0 0 24px rgba(231,203,168,.25)",
          pointerEvents: "none",
        }}
      />
      <div
        ref={shipRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "min(74vw, 780px)",
          minWidth: 270,
          transform: "none",
          willChange: "transform, filter",
        }}
      >
        <svg viewBox="0 0 640 190" width="100%" height="auto" role="presentation">
          <defs>
            <linearGradient id={hullGradientId} x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#6A5268" />
              <stop offset="0.42" stopColor="#211923" />
              <stop offset="1" stopColor="#0B080D" />
            </linearGradient>
            <linearGradient id={glassGradientId} x1="0" x2="1">
              <stop offset="0" stopColor="#FF6B67" stopOpacity=".18" />
              <stop offset="1" stopColor="#E7CBA8" stopOpacity=".8" />
            </linearGradient>
            <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {/* Stylized interceptor silhouette, nose pointing right. */}
          <path d="M46 95 L176 78 L259 22 L294 29 L270 78 L464 82 L583 95 L464 108 L270 112 L294 161 L259 168 L176 112 Z" fill={`url(#${hullGradientId})`} stroke="#E7CBA8" strokeOpacity=".82" strokeWidth="2.2" />
          <path d="M132 94 L248 88 L303 83 L493 91 L493 99 L303 107 L248 102 Z" fill="#302333" stroke="#FF6B67" strokeOpacity=".78" strokeWidth="1.4" />
          <path d="M294 78 L364 82 L397 95 L364 108 L294 112 L324 95 Z" fill={`url(#${glassGradientId})`} stroke="#F2EDE8" strokeOpacity=".55" strokeWidth="1.4" />
          <path d="M58 92 L139 84 L150 95 L139 106 L58 98 Z" fill="#0B080D" stroke="#FF6B67" strokeWidth="2" />
          <path d="M46 95 L176 78 L259 22 L294 29 L270 78 L464 82 L583 95 L464 108 L270 112 L294 161 L259 168 L176 112 Z" fill="none" stroke="#FF6B67" strokeOpacity=".35" strokeWidth="1" filter={`url(#${glowFilterId})`} />
          <path d="M178 80 L252 37 M178 110 L252 153 M404 84 L500 90 M404 106 L500 100" fill="none" stroke="#E7CBA8" strokeOpacity=".48" strokeWidth="1.5" />
          <path d="M29 88 L90 88 M29 102 L90 102" stroke="#FF6B67" strokeWidth="3" strokeLinecap="round" filter={`url(#${glowFilterId})`} />
          <circle cx="48" cy="95" r="7" fill="#FF6B67" filter={`url(#${glowFilterId})`} />
        </svg>
      </div>
      <div
        ref={flashRef}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          background: "radial-gradient(ellipse at 50% 50%, rgba(255,107,103,.15), transparent 58%)",
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
}
