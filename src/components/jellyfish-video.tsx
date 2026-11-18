"use client";

import { useEffect, useRef, useState } from "react";

export function JellyfishVideo({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReady(false); setMotionAllowed(!preference.matches); };
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || !motionAllowed || failed) return;
    let inView = false;
    let disposed = false;
    const synchronize = () => {
      if (inView && !document.hidden) {
        void video.play().then(() => { if (disposed) video.pause(); }).catch(() => {
          // Keep the poster visible if the browser refuses automatic playback.
        });
      } else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      synchronize();
    }, { threshold: .05 });
    observer.observe(container);
    document.addEventListener("visibilitychange", synchronize);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", synchronize);
      video.pause();
    };
  }, [motionAllowed, failed]);

  return <div ref={containerRef} className={`jellyfish ${className}`} data-video-ready={motionAllowed && ready && !failed}>
    <div className="jellyfish-visual" aria-hidden="true">
      <img className="jellyfish-media jellyfish-poster" src="/assets/medusa-roja-poster.webp" width="960" height="540" alt="" draggable="false" />
      {motionAllowed && !failed && <video
        ref={videoRef}
        className="jellyfish-media jellyfish-animation"
        src="/assets/medusa-roja.mp4"
        poster="/assets/medusa-roja-poster.webp"
        width="1920"
        height="1080"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        tabIndex={-1}
        onPlaying={() => setReady(true)}
        onError={() => { setReady(false); setFailed(true); }}
      />}
    </div>
  </div>;
}
