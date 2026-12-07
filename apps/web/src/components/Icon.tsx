import type { CSSProperties } from 'react';

export interface IconProps {
  name: string;
  size?: number;
  filled?: boolean;
  weight?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 20, filled = false, weight = 400, className, style }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={className ? `material-symbols-rounded ${className}` : 'material-symbols-rounded'}
      style={{
        fontSize: size,
        lineHeight: 1,
        flexShrink: 0,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${Math.min(
          48,
          Math.max(20, size),
        )}`,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
