import styles from './ClimateChart.module.css';

export type ClimateChartProps = {
  // Povprečne mesečne vrednosti od januarja do decembra
  temperature: number[];
  precipitation: number[];
  place?: string;
  monthLabels?: string[];
  temperatureLabel?: string;
  precipitationLabel?: string;
};

const WIDTH = 320;
const HEIGHT = 200;
const PADDING = { top: 16, right: 40, bottom: 26, left: 36 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;
const DEFAULT_MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

// Klimogram po šolskem dogovoru: 10 °C na levi osi ustreza 20 mm padavin na desni
const MM_PER_DEGREE = 2;

const niceStep = (range: number) => (range > 60 ? 20 : range > 30 ? 10 : 5);

const ClimateChart = ({
  temperature,
  precipitation,
  place,
  monthLabels = DEFAULT_MONTHS,
  temperatureLabel = '°C',
  precipitationLabel = 'mm',
}: ClimateChartProps) => {
  const minTemperature = Math.min(0, Math.floor(Math.min(...temperature) / 10) * 10);
  const maxTemperature = Math.max(
    Math.ceil(Math.max(...temperature) / 10) * 10,
    Math.ceil(Math.max(...precipitation) / MM_PER_DEGREE / 10) * 10,
    10,
  );
  const range = maxTemperature - minTemperature;
  const y = (degrees: number) => PADDING.top + PLOT_HEIGHT - ((degrees - minTemperature) / range) * PLOT_HEIGHT;
  const zeroY = y(Math.max(0, minTemperature));
  const columnWidth = PLOT_WIDTH / 12;
  const x = (month: number) => PADDING.left + columnWidth * month + columnWidth / 2;

  const step = niceStep(range);
  const ticks: number[] = [];
  for (let value = minTemperature; value <= maxTemperature; value += step) ticks.push(value);

  const temperaturePath = temperature.map((value, month) => `${month === 0 ? 'M' : 'L'}${x(month)},${y(value)}`).join(' ');

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={styles.chart} role="img" aria-label="Klimogram">
        {ticks.map((value) => (
          <g key={value}>
            <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={y(value)} y2={y(value)} className={styles.grid} />
            <text x={PADDING.left - 6} y={y(value) + 3} className={`${styles.tick} ${styles.temperatureTick}`}>
              {value}
            </text>
            {value >= 0 && (
              <text x={WIDTH - PADDING.right + 6} y={y(value) + 3} className={`${styles.tick} ${styles.precipitationTick}`}>
                {value * MM_PER_DEGREE}
              </text>
            )}
          </g>
        ))}
        {precipitation.map((value, month) => (
          <rect
            key={month}
            x={x(month) - columnWidth * 0.35}
            width={columnWidth * 0.7}
            y={y(value / MM_PER_DEGREE)}
            height={Math.max(0, zeroY - y(value / MM_PER_DEGREE))}
            className={styles.bar}
          />
        ))}
        <path d={temperaturePath} className={styles.line} />
        {temperature.map((value, month) => (
          <circle key={month} cx={x(month)} cy={y(value)} r={2.5} className={styles.point} />
        ))}
        {monthLabels.map((label, month) => (
          <text key={month} x={x(month)} y={HEIGHT - 8} className={styles.month}>
            {label}
          </text>
        ))}
        <text x={PADDING.left - 6} y={10} className={`${styles.unit} ${styles.temperatureTick}`}>
          {temperatureLabel}
        </text>
        <text x={WIDTH - PADDING.right + 6} y={10} className={`${styles.unit} ${styles.precipitationTick}`}>
          {precipitationLabel}
        </text>
      </svg>
      {place && <figcaption className={styles.caption}>{place}</figcaption>}
    </figure>
  );
};

export default ClimateChart;
