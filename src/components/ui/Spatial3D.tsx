"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface SpatialCard3DProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  maxTilt?: number;
  restRotateX?: number;
  restRotateY?: number;
  perspective?: number;
  glare?: boolean;
  glareColor?: string;
}

/**
 * Pointer-reactive true-3D container using CSS perspective + GPU spring rotation.
 * Automatically disabled on touch/coarse pointers and when prefers-reduced-motion is enabled.
 */
export function SpatialCard3D({
  children,
  className = "",
  innerClassName = "",
  maxTilt = 6,
  restRotateX = 0,
  restRotateY = 0,
  perspective = 1250,
  glare = true,
  glareColor = "rgba(132, 228, 181, 0.14)",
}: SpatialCard3DProps) {
  const prefersReduced = useReducedMotion();
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    setIsTouchDevice(coarseQuery.matches || navigator.maxTouchPoints > 0);
  }, []);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(35);

  const springConfig = { stiffness: 170, damping: 24, mass: 0.65 };
  const rawRotateX = useTransform(mouseY, [-1, 1], [restRotateX + maxTilt, restRotateX - maxTilt]);
  const rawRotateY = useTransform(mouseX, [-1, 1], [restRotateY - maxTilt, restRotateY + maxTilt]);

  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);
  const springGlareX = useSpring(glareX, { stiffness: 140, damping: 26 });
  const springGlareY = useSpring(glareY, { stiffness: 140, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${springGlareX}% ${springGlareY}%, ${glareColor}, transparent 68%)`;

  const disable3D = Boolean(prefersReduced || isTouchDevice);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disable3D || e.pointerType === "touch") return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(Math.max(-1, Math.min(1, nx)));
    mouseY.set(Math.max(-1, Math.min(1, ny)));
    glareX.set(((e.clientX - rect.left) / rect.width) * 100);
    glareY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    glareX.set(50);
    glareY.set(35);
  };

  if (disable3D) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: `${perspective}px` }}
      className={`spatial-perspective ${className}`}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          transformOrigin: "center center",
        }}
        className={`relative w-full h-full ${innerClassName}`}
      >
        {glare && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg, transform: "translateZ(2px)" }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-10 mix-blend-screen opacity-70"
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}

interface SpatialLayerProps {
  children: React.ReactNode;
  depth?: number;
  className?: string;
}

export function SpatialLayer({ children, depth = 20, className = "" }: SpatialLayerProps) {
  const prefersReduced = useReducedMotion();
  return (
    <div
      style={
        prefersReduced
          ? undefined
          : {
              transform: `translateZ(${depth}px)`,
              transformStyle: "preserve-3d",
            }
      }
      className={className}
    >
      {children}
    </div>
  );
}
