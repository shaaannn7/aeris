"use client";

import React from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { AERIS_DURATION, AERIS_EASE, AERIS_SPRINGS } from "@/lib/ui/motion-tokens";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Ultra-thin scroll progress bar using compositor-only `scaleX`.
 */
export function AtmosphericScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 origin-left pointer-events-none bg-gradient-to-r from-accent/40 via-accent to-emerald-200/80"
      style={{ scaleX }}
    />
  );
}

/**
 * Floating Liquid Glass lens indicator for segmented tabs and nav bars.
 * Always give each tab bar a unique `layoutId` across mounted trees.
 */
export function MotionTabPill({
  layoutId,
  variant = "glass",
  className = "rounded-full",
}: {
  layoutId: string;
  variant?: "glass" | "mint";
  className?: string;
}) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={AERIS_SPRINGS.pill}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none ${className} ${
        variant === "mint" ? "lg-segment-active-mint" : "lg-segment-active"
      }`}
    />
  );
}

/**
 * Scroll-triggered entrance for cards and editorial sections (runs once).
 */
export function RevealCard({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 1, transform: "translateY(10px)" }}
      whileInView={{ opacity: 1, transform: "translateY(0px)" }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: reduce ? 0.01 : AERIS_DURATION.editorial,
        delay,
        ease: AERIS_EASE.smooth,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Gentle entrance wrapper for route pages inside AppShell without ever blanking SSR/hydration.
 */
export function RouteTransitionShell({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      key={routeKey}
      initial={reduce ? false : { opacity: 1, transform: "translateY(8px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{
        duration: reduce ? 0.01 : AERIS_DURATION.normal,
        ease: AERIS_EASE.smooth,
      }}
    >
      {children}
    </motion.div>
  );
}
