'use client';

import { useEffect, useState } from 'react';
import { Modal, ProgressBar } from '@meridiani/components';
import { getHistory, getProgress, type HistoryEntry, type Progress } from '@/api/apiProgressService';
import { gameText } from './gameText';
import styles from './Dashboard.module.css';

type DashboardProps = {
  onClose: () => void;
  // Odpre izbiro kategorije za sklop, ki ga je treba vaditi
  onPractice: (topicId: string) => void;
};

const text = gameText.dashboard;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('sl-SI', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

// Pregled napredka prijavljenega dijaka: pripravljenost na maturo, šibke točke, sklopi in zadnje igre
function Dashboard({ onClose, onPractice }: DashboardProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getProgress(), getHistory()])
      .then(([loadedProgress, loadedHistory]) => {
        if (!isCurrent) return;
        setProgress(loadedProgress);
        // Igre, ki so bile prekinjene pred prvim odgovorom, ne povedo ničesar
        setHistory(loadedHistory.filter(({ answerCount }) => answerCount > 0));
      })
      .catch(() => isCurrent && setError(text.error));
    return () => {
      isCurrent = false;
    };
  }, []);

  const practicedThemes = progress?.themes
    .map((theme) => ({ ...theme, topics: theme.topics.filter(({ answeredCount }) => answeredCount > 0) }))
    .filter(({ topics }) => topics.length > 0);

  return (
    <Modal isOpen className={styles.dashboard}>
      <button type="button" className={styles.close} onClick={onClose} aria-label={text.close}>
        ×
      </button>
      <p className={styles.eyebrow}>{text.eyebrow}</p>
      <h1 className={styles.title}>{text.title}</h1>

      {error && <p className={styles.status}>{error}</p>}
      {!progress && !error && <p className={styles.status}>{text.loading}</p>}

      {progress && (
        <div className={styles.grid}>
          <section className={`${styles.card} ${styles.readiness}`}>
            <h2 className={styles.cardTitle}>{text.readinessTitle}</h2>
            <ProgressBar size="large" label={text.readinessLabel} value={progress.readiness} detail={text.readinessHint} />
            <div className={styles.stats}>
              <span>
                <strong>{progress.answeredCount}</strong> {text.answered}
              </span>
              <span>
                <strong>{progress.correctCount}</strong> {text.correct}
              </span>
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{text.weakTitle}</h2>
            {progress.weakSpots.length === 0 ? (
              <p className={styles.empty}>{text.weakEmpty}</p>
            ) : (
              <ul className={styles.list}>
                {progress.weakSpots.map((topic) => (
                  <li key={topic.id} className={styles.weakSpot}>
                    <span>
                      <strong>{topic.name}</strong>
                      <span className={styles.muted}>{text.accuracy(topic.accuracy)}</span>
                    </span>
                    <button type="button" className={styles.practice} onClick={() => onPractice(topic.id)}>
                      {text.practice}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={`${styles.card} ${styles.wide}`}>
            <h2 className={styles.cardTitle}>{text.topicsTitle}</h2>
            {!practicedThemes?.length ? (
              <p className={styles.empty}>{text.topicsEmpty}</p>
            ) : (
              practicedThemes.map((theme) => (
                <div key={theme.id} className={styles.theme}>
                  <h3 className={styles.themeName}>{theme.name}</h3>
                  {theme.topics.map((topic) => (
                    <ProgressBar
                      key={topic.id}
                      label={topic.name}
                      value={topic.mastery}
                      detail={text.topicDetail(topic.answeredCount, topic.questionCount)}
                    />
                  ))}
                </div>
              ))
            )}
          </section>

          <section className={`${styles.card} ${styles.wide}`}>
            <h2 className={styles.cardTitle}>{text.historyTitle}</h2>
            {history.length === 0 ? (
              <p className={styles.empty}>{text.historyEmpty}</p>
            ) : (
              <ul className={styles.list}>
                {history.slice(0, 6).map((entry) => (
                  <li key={entry.id} className={styles.historyRow}>
                    <span className={styles.historyName}>
                      {entry.topicName ?? text.modeNames[entry.mode]}
                      {entry.mode === 'exam' && <span className={styles.badge}>{text.modeNames.exam}</span>}
                    </span>
                    <span className={styles.muted}>{formatDate(entry.startedAt)}</span>
                    <span>{text.historyScore(entry.correctCount, entry.answerCount)}</span>
                    <strong>{entry.points}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}

export default Dashboard;
