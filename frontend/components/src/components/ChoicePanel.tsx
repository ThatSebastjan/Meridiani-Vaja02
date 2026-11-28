import { type ReactNode } from 'react';
import GameButton from './GameButton';
import type { QuestionFeedback } from './QuestionPanel';
import styles from './ChoicePanel.module.css';

export type ChoicePanelProps = {
  prompt: ReactNode;
  hint?: ReactNode;
  questionLabel?: ReactNode;
  // Klimogram, profil prsti ali drugo gradivo nad možnostmi
  media?: ReactNode;
  options: string[];
  selectedOption?: string | null;
  onSelect: (option: string) => void;
  onSubmit: (option: string) => void;
  // Po oddaji: pravilna možnost in ocena odgovora
  correctOption?: string | null;
  feedback?: QuestionFeedback;
  fact?: ReactNode;
  onNext?: () => void;
  submitLabel?: ReactNode;
  nextLabel?: ReactNode;
};

const optionClass = (option: string, selected: string | null | undefined, correct: string | null | undefined) => {
  if (correct) {
    if (option === correct) return styles.optionCorrect;
    if (option === selected) return styles.optionWrong;
    return styles.optionDimmed;
  }
  return option === selected ? styles.optionSelected : '';
};

const ChoicePanel = ({
  prompt,
  hint,
  questionLabel,
  media,
  options,
  selectedOption,
  onSelect,
  onSubmit,
  correctOption,
  feedback,
  fact,
  onNext,
  submitLabel,
  nextLabel,
}: ChoicePanelProps) => {
  const isAnswered = feedback !== undefined;

  return (
    <section className={`${styles.panel} ${feedback ? styles[feedback] : ''}`}>
      {questionLabel && <span className={styles.eyebrow}>{questionLabel}</span>}
      <h2 className={styles.prompt}>{prompt}</h2>
      {hint && !isAnswered && <p className={styles.hint}>{hint}</p>}
      {media && <div className={styles.media}>{media}</div>}
      <div className={styles.options} role="radiogroup">
        {options.map((option, index) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === selectedOption}
            disabled={isAnswered}
            className={`${styles.option} ${optionClass(option, selectedOption, correctOption)}`}
            onClick={() => onSelect(option)}
          >
            <span className={styles.optionKey}>{String.fromCharCode(65 + index)}</span>
            {option}
          </button>
        ))}
      </div>
      {isAnswered && fact && <p className={styles.fact}>{fact}</p>}
      <div className={styles.actions}>
        {isAnswered ? (
          onNext && <GameButton type="next" onClick={onNext} label={nextLabel} />
        ) : (
          <GameButton
            type="submit"
            disabled={!selectedOption}
            onClick={() => selectedOption && onSubmit(selectedOption)}
            label={submitLabel}
          />
        )}
      </div>
    </section>
  );
};

export default ChoicePanel;
