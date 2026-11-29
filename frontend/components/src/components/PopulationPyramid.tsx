import styles from './PopulationPyramid.module.css';

export type PopulationGroup = {
  age: string;
  // Delež vseh prebivalcev v odstotkih
  male: number;
  female: number;
};

export type PopulationPyramidProps = {
  // Od najmlajše do najstarejše skupine; narisane so od spodaj navzgor
  groups: PopulationGroup[];
  maleLabel?: string;
  femaleLabel?: string;
};

const WIDTH = 300;
const ROW_HEIGHT = 18;
const CENTER_GAP = 44;
const TOP = 20;
const BOTTOM = 18;

const PopulationPyramid = ({ groups, maleLabel = 'Moški', femaleLabel = 'Ženske' }: PopulationPyramidProps) => {
  const height = TOP + groups.length * ROW_HEIGHT + BOTTOM;
  const maxShare = Math.max(...groups.flatMap(({ male, female }) => [male, female]));
  // Os zaokroži navzgor na celo število odstotkov
  const axisMax = Math.ceil(maxShare);
  const halfWidth = (WIDTH - CENTER_GAP) / 2 - 8;
  const centerX = WIDTH / 2;
  const barWidth = (share: number) => (share / axisMax) * halfWidth;
  const rows = [...groups].reverse();

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className={styles.pyramid} role="img" aria-label="Starostna piramida">
      <text x={centerX - CENTER_GAP / 2 - 4} y={12} className={`${styles.legend} ${styles.maleText}`}>
        {maleLabel}
      </text>
      <text x={centerX + CENTER_GAP / 2 + 4} y={12} className={`${styles.legend} ${styles.femaleText}`}>
        {femaleLabel}
      </text>
      {rows.map(({ age, male, female }, index) => {
        const y = TOP + index * ROW_HEIGHT;
        return (
          <g key={age}>
            <rect
              x={centerX - CENTER_GAP / 2 - barWidth(male)}
              y={y + 2}
              width={barWidth(male)}
              height={ROW_HEIGHT - 4}
              className={styles.male}
            />
            <rect x={centerX + CENTER_GAP / 2} y={y + 2} width={barWidth(female)} height={ROW_HEIGHT - 4} className={styles.female} />
            <text x={centerX} y={y + ROW_HEIGHT / 2 + 3} className={styles.age}>
              {age}
            </text>
          </g>
        );
      })}
      <text x={centerX - CENTER_GAP / 2 - halfWidth} y={height - 4} className={styles.axis}>
        {axisMax} %
      </text>
      <text x={centerX + CENTER_GAP / 2 + halfWidth} y={height - 4} className={`${styles.axis} ${styles.axisRight}`}>
        {axisMax} %
      </text>
    </svg>
  );
};

export default PopulationPyramid;
