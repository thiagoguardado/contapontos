import type { CSSProperties } from "react";
import "./monthly.css";
import "./effects.css";

// Stagger the particles across the viewport without a timer or random rerenders.
const particles = Array.from({ length: 18 }, (_, i) => ({
  "--position": `${(i * 37 + 3) % 100}%`,
  "--phase": -((i * 7 + 1) % 18) / 18,
  "--speed": .8 + (i * 3 % 7) / 14,
  "--scale": .65 + (i * 5 % 8) / 14,
  "--sway": `${(i % 2 ? -1 : 1) * (18 + i * 7 % 35)}px`,
  "--alpha": .28 + (i % 4) * .08,
} as CSSProperties));

export function MonthlyEffects() {
  return (
    <div className="monthly-effects" aria-hidden="true">
      {particles.map((style, index) => <span key={index} style={style} />)}
    </div>
  );
}
