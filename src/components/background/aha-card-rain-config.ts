export const AHA_CARD_RAIN_CONFIG = {
  desktopCount: 10,
  mobileCount: 5,
  mobileBreakpoint: 700,
  minTravelSeconds: 12,
  maxTravelSeconds: 24,
  desktopScale: 1,
  mobileScale: 0.62,
  rotationScale: 1,
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
  depthLayers: 4,
};

export const AHA_CARD_TEXTURES = ["A", "K", "J", "10", "back"].map(
  (face) => `/assets/aha-cards/aha-${face}.${face === "back" ? "png" : "webp"}`,
);
