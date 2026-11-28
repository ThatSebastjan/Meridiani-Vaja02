import styles from './SoilProfile.module.css';

export type SoilHorizon = {
  code: string;
  // Globina spodnjega roba horizonta v centimetrih
  depthCm: number;
  color: string;
};

export type SoilProfileProps = {
  horizons: SoilHorizon[];
  highlighted?: string;
  // Ko je true, se namesto oznake označenega horizonta pokaže vprašaj
  hideHighlightedCode?: boolean;
};

const WIDTH = 220;
const HEIGHT = 220;
const COLUMN = { x: 70, width: 90 };

// Svetle barve horizontov potrebujejo temno besedilo
const textColor = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  const brightness = ((value >> 16) & 255) * 0.299 + ((value >> 8) & 255) * 0.587 + (value & 255) * 0.114;
  return brightness > 140 ? '#17213d' : '#ffffff';
};

const SoilProfile = ({ horizons, highlighted, hideHighlightedCode = false }: SoilProfileProps) => {
  const maxDepth = horizons[horizons.length - 1]?.depthCm ?? 1;
  const y = (depth: number) => 10 + (depth / maxDepth) * (HEIGHT - 20);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={styles.profile} role="img" aria-label="Profil prsti">
      {horizons.map((horizon, index) => {
        const top = y(index === 0 ? 0 : horizons[index - 1].depthCm);
        const bottom = y(horizon.depthCm);
        const isHighlighted = horizon.code === highlighted;
        const label = isHighlighted && hideHighlightedCode ? '?' : horizon.code;
        return (
          <g key={horizon.code}>
            <rect x={COLUMN.x} y={top} width={COLUMN.width} height={bottom - top} fill={horizon.color} />
            <text x={COLUMN.x + COLUMN.width / 2} y={(top + bottom) / 2 + 5} fill={textColor(horizon.color)} className={styles.code}>
              {label}
            </text>
            <text x={COLUMN.x - 8} y={bottom + 3} className={styles.depth}>
              {horizon.depthCm} cm
            </text>
            {isHighlighted && (
              <>
                <rect x={COLUMN.x - 2} y={top} width={COLUMN.width + 4} height={bottom - top} className={styles.highlight} />
                <path d={`M${COLUMN.x + COLUMN.width + 34},${(top + bottom) / 2} h-24 m8,-6 l-8,6 l8,6`} className={styles.arrow} />
              </>
            )}
          </g>
        );
      })}
      <text x={COLUMN.x - 8} y={13} className={styles.depth}>
        0 cm
      </text>
    </svg>
  );
};

export default SoilProfile;
