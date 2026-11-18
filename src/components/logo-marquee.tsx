"use client";

import { useId, type CSSProperties } from "react";
import type { BrandLogo } from "@/lib/brands";
import styles from "./logo-marquee.module.css";

type LogoMarqueeProps = {
  title: string;
  description?: string;
  rows: readonly [readonly BrandLogo[], readonly BrandLogo[]];
  durations?: readonly [number, number];
};

export function LogoMarquee({ title, description, rows, durations }: LogoMarqueeProps) {
  const id = useId();
  return (
    <section className={styles.section} aria-labelledby={`${id}-title`} data-logo-marquee>
      <div className={`wrap ${styles.heading}`}>
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className={styles.rows}>
        {rows.map((logos, rowIndex) => {
          if (!logos.length) return null;
          const requestedDuration = durations?.[rowIndex];
          const duration = requestedDuration !== undefined && Number.isFinite(requestedDuration)
            ? Math.max(25, requestedDuration)
            : Math.max(32, logos.length * 4.5);
          return (
            <div key={rowIndex} className={styles.viewport} data-marquee-row data-direction={rowIndex === 0 ? "left" : "right"}>
              <div className={styles.track} style={{ "--marquee-duration": `${duration}s` } as CSSProperties} data-marquee-track>
                {[false, true].map((duplicate) => (
                  <ul
                    key={String(duplicate)}
                    className={styles.group}
                    aria-hidden={duplicate ? true : undefined}
                    aria-label={duplicate ? undefined : `Tecnologías, fila ${rowIndex + 1}`}
                    data-marquee-group={duplicate ? "copy" : "original"}
                  >
                    {logos.map((logo) => (
                      <li key={logo.id} className={styles.logo} data-wordmark={Boolean(logo.wordmark)}>
                        <img
                          src={logo.src}
                          alt={duplicate ? "" : logo.name}
                          width={logo.width}
                          height={logo.height}
                          decoding="async"
                          draggable="false"
                        />
                        {!logo.wordmark && <span aria-hidden="true">{logo.name}</span>}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
