import type { CSSProperties } from "react";
import "./christmas.css";

const flakes = Array.from({ length: 24 }, (_, index) => ({
  x: (index * 37 + 8) % 100,
  size: 2 + (index * 5) % 4,
  duration: 15 + (index * 7) % 13,
  delay: (index * 11) % 27,
  drift: index % 2 ? 22 + index % 11 : -18 - index % 13,
  opacity: .24 + (index % 5) * .09,
}));

export function ChristmasSnow() {
  return (
    <div className="christmas-snow" aria-hidden="true">
      {flakes.map(({ x, size, duration, delay, drift, opacity }, index) => (
        <span key={index} style={{
          "--flake-x": `${x}%`,
          "--flake-size": `${size}px`,
          "--flake-duration": `${duration}s`,
          "--flake-delay": `${-delay}s`,
          "--flake-drift": `${drift}px`,
          "--flake-opacity": opacity,
        } as CSSProperties} />
      ))}
    </div>
  );
}
