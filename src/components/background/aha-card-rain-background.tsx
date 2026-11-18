"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import styles from "./aha-card-rain-background.module.css";
import { AHA_CARD_RAIN_CONFIG as config, AHA_CARD_TEXTURES } from "./aha-card-rain-config";

const AnimatedRain = dynamic(() => import("./aha-card-rain-scene"), { ssr: false });

function StaticRain() {
  return <div className={styles.still}>
    {AHA_CARD_TEXTURES.map((url) => <span key={url} style={{ "--card-art": `url(${url})` } as CSSProperties} />)}
  </div>;
}

class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <StaticRain /> : this.props.children;
  }
}

export function AhaCardRainBackground() {
  const [env, setEnv] = useState<{ reduce: boolean; mobile: boolean; hidden: boolean }>();
  const [failed, setFailed] = useState(false);
  const onFailure = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia(`(max-width: ${config.mobileBreakpoint - 1}px)`);
    const update = () => setEnv({ reduce: motion.matches, mobile: mobile.matches, hidden: document.hidden });
    update();
    motion.addEventListener("change", update);
    mobile.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      motion.removeEventListener("change", update);
      mobile.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div className={styles.background} data-aha-card-rain aria-hidden="true" inert>
      {env && (env.reduce || failed ? <StaticRain /> : (
        <WebGLBoundary>
          <AnimatedRain mobile={env.mobile} paused={env.hidden} onFailure={onFailure} />
        </WebGLBoundary>
      ))}
    </div>
  );
}
