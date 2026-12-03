import type { ReactNode } from 'react';
import styles from './ProgressBar.module.css';

export type ProgressBarProps = {
  label: ReactNode;
  // Odstotek 0–100
  value: number;
  detail?: ReactNode;
  size?: 'default' | 'large';
};

// Barva pove, kako dobro je snov obvladana: rdeča pod 40 %, rumena pod 70 %, sicer zelena
const tone = (value: number) => (value < 40 ? styles.low : value < 70 ? styles.medium : styles.high);

const ProgressBar = ({ label, value, detail, size = 'default' }: ProgressBarProps) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={`${styles.progress} ${size === 'large' ? styles.large : ''}`}>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        <span className={styles.value}>{clamped} %</span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
      >
        <div className={`${styles.fill} ${tone(clamped)}`} style={{ width: `${clamped}%` }} />
      </div>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  );
};

export default ProgressBar;
