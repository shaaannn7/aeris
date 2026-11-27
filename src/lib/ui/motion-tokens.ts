export const AERIS_EASE = {
  smooth: [0.22, 1, 0.36, 1] as [number, number, number, number],
  springCurve: [0.32, 0.72, 0, 1] as [number, number, number, number],
  sharp: [0.4, 0, 0.2, 1] as [number, number, number, number],
};

export const AERIS_DURATION = {
  fast: 0.16,
  normal: 0.28,
  editorial: 0.42,
};

export const AERIS_SPRINGS = {
  pill: {
    type: "spring" as const,
    stiffness: 460,
    damping: 36,
    mass: 0.85,
  },
  snappy: {
    type: "spring" as const,
    stiffness: 380,
    damping: 30,
  },
  gentle: {
    type: "spring" as const,
    stiffness: 220,
    damping: 26,
  },
};
