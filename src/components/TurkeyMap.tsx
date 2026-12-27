import type { CSSProperties, ReactNode } from "react";
import { MAP_HEIGHT, MAP_WIDTH, shapes } from "@/games/turkiye-haritasi/shapes";

type Props = {
  /** Plakaya göre renk */
  fill: (plate: number) => string;
  /** Yalnızca haritanın bir parçasını gösterir: x, y, genişlik, yükseklik */
  view?: readonly [number, number, number, number];
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export function TurkeyMap({ fill, view = [0, 0, MAP_WIDTH, MAP_HEIGHT], label, className, style, children }: Props) {
  return (
    <svg viewBox={view.join(" ")} className={className} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g stroke="#6f79a3" strokeWidth="1.2" strokeLinejoin="round">
        {shapes.map(({ d }, i) => (
          <path key={i} d={d} fill={fill(i + 1)} />
        ))}
      </g>
      {children}
    </svg>
  );
}
