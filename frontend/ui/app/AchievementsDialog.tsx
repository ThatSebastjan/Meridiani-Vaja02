'use client';

import { Modal, ProgressBar } from '@meridiani/components';
import type { Achievements } from '@/api/apiAchievementsService';
import { gameText } from './gameText';
import styles from './AchievementsDialog.module.css';

type AchievementsDialogProps = {
  achievements: Achievements | null;
  onClose: () => void;
};

const text = gameText.achievements;

// Niz dni in zbirka značk; neosvojene značke pokažejo, koliko še manjka
function AchievementsDialog({ achievements, onClose }: AchievementsDialogProps) {
  const earnedCount = achievements?.badges.filter(({ earned }) => earned).length ?? 0;

  return (
    <Modal isOpen className={styles.dialog}>
      <button type="button" className={styles.close} onClick={onClose} aria-label={text.close}>
        ×
      </button>
      <p className={styles.eyebrow}>{text.eyebrow}</p>
      <h1 className={styles.title}>{text.title}</h1>
      {!achievements && <p className={styles.muted}>{text.loading}</p>}
      {achievements && (
        <>
          <section className={styles.streak}>
            <span className={styles.flame} aria-hidden="true">
              🔥
            </span>
            <div>
              <h2 className={styles.streakTitle}>{text.streakCurrent(achievements.streak.current)}</h2>
              <p className={styles.muted}>
                {achievements.streak.playedToday ? text.streakToday : text.streakNotToday} {text.streakBest(achievements.streak.best)}
              </p>
            </div>
          </section>
          <p className={styles.muted}>{text.earned(earnedCount, achievements.badges.length)}</p>
          <ul className={styles.badges}>
            {achievements.badges.map((badge) => {
              const info = gameText.badges[badge.id];
              return (
                <li key={badge.id} className={`${styles.badge} ${badge.earned ? styles.earned : ''}`}>
                  <span className={styles.badgeIcon} aria-hidden="true">
                    {info?.icon ?? '⭐'}
                  </span>
                  <strong className={styles.badgeName}>{info?.name ?? badge.id}</strong>
                  <span className={styles.badgeDescription}>{info?.description}</span>
                  {!badge.earned && (
                    <ProgressBar
                      label=""
                      value={(badge.progress / badge.target) * 100}
                      detail={text.progress(badge.progress, badge.target)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Modal>
  );
}

export default AchievementsDialog;
