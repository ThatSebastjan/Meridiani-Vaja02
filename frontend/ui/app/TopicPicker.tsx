'use client';

import { Card } from '@meridiani/components';
import type { CurriculumTheme, CurriculumTopic, QuestionCategory } from '@/api/types';
import { gameText } from './gameText';
import styles from './TopicPicker.module.css';
import type { StudyStyle } from './useGame';

type TopicPickerProps = {
  themes: CurriculumTheme[] | null;
  selectedTopic: CurriculumTopic | null;
  loadingModeId: string | null;
  onSelectTopic: (topic: CurriculumTopic) => void;
  onSelectCategory: (topic: CurriculumTopic, category: QuestionCategory | null) => void;
  onSelectCountryGuess: () => void;
  countryGuessModeId: string;
  studyStyle: StudyStyle;
  onStudyStyleChange: (style: StudyStyle) => void;
  // Število vprašanj za ponovitev; kartica se pokaže samo, ko je večje od 0
  reviewCount: number;
  onSelectReview: () => void;
  reviewModeId: string;
  dailyDone: boolean;
  onSelectDaily: () => void;
  dailyModeId: string;
};

const modeId = (topic: CurriculumTopic, category: QuestionCategory | null, style: StudyStyle) =>
  `${topic.id}:${category ?? 'all'}:${style}`;

const STUDY_STYLES = [
  { style: 'learn', label: gameText.study.learn, description: gameText.study.learnDescription },
  { style: 'exam', label: gameText.study.exam, description: gameText.study.examDescription },
] as const;

// Izbira med učenjem in preverjanjem znanja, ki velja za vse kategorije sklopa
const StudyStyleSwitch = ({ value, onChange }: { value: StudyStyle; onChange: (style: StudyStyle) => void }) => (
  <div className={styles.studySwitch} role="radiogroup" aria-label={gameText.study.label}>
    {STUDY_STYLES.map(({ style, label, description }) => (
      <button
        key={style}
        type="button"
        role="radio"
        aria-checked={value === style}
        className={`${styles.studyOption} ${value === style ? styles.studyOptionActive : ''}`}
        onClick={() => onChange(style)}
      >
        <span className={styles.studyLabel}>{label}</span>
        <span className={styles.studyDescription}>{description}</span>
      </button>
    ))}
  </div>
);

const ActionLabel = ({ isLoading, label }: { isLoading: boolean; label: string }) => (
  <span className={styles.action}>
    {isLoading ? gameText.modes.loadingAction : label}
    {!isLoading && <span> {gameText.modes.actionArrow}</span>}
  </span>
);

// Prvi korak: sklopi po temah učnega načrta in izziv Ugotovi državo
const TopicList = ({
  themes,
  loadingModeId,
  onSelectTopic,
  onSelectCountryGuess,
  countryGuessModeId,
  reviewCount,
  onSelectReview,
  reviewModeId,
  dailyDone,
  onSelectDaily,
  dailyModeId,
}: Omit<TopicPickerProps, 'selectedTopic' | 'onSelectCategory' | 'studyStyle' | 'onStudyStyleChange'>) => (
  <>
    {themes === null && <p className={styles.status}>{gameText.topics.loading}</p>}
    <Card onClick={onSelectDaily} className={dailyDone ? styles.dailyDone : styles.dailyCard}>
      <span className={styles.eyebrow}>{gameText.daily.theme}</span>
      <span className={styles.title}>
        {gameText.daily.icon} {gameText.daily.name}
      </span>
      <span className={styles.description}>{dailyDone ? gameText.daily.doneDescription : gameText.daily.description}</span>
      <ActionLabel
        isLoading={loadingModeId === dailyModeId}
        label={dailyDone ? gameText.daily.doneLabel : gameText.modes.startAction}
      />
    </Card>
    {reviewCount > 0 && (
      <Card onClick={onSelectReview} className={styles.reviewCard}>
        <span className={styles.eyebrow}>{gameText.review.theme}</span>
        <span className={styles.title}>
          {gameText.review.icon} {gameText.review.name}
        </span>
        <span className={styles.description}>{gameText.review.description(reviewCount)}</span>
        <ActionLabel isLoading={loadingModeId === reviewModeId} label={gameText.modes.startAction} />
      </Card>
    )}
    {themes?.map((theme) =>
      theme.topics.map((topic) => (
        <Card key={topic.id} onClick={() => onSelectTopic(topic)}>
          <span className={styles.eyebrow}>{theme.name}</span>
          <span className={styles.title}>{topic.name}</span>
          <span className={styles.description}>{gameText.topics.questionCount(topic.questionCount)}</span>
          <ActionLabel isLoading={false} label={gameText.topics.chooseAction} />
        </Card>
      )),
    )}
    <Card onClick={onSelectCountryGuess}>
      <span className={styles.eyebrow}>{gameText.topics.challengesTheme}</span>
      <span className={styles.title}>
        {gameText.modes.guessCountry.icon} {gameText.modes.guessCountry.name}
      </span>
      <span className={styles.description}>{gameText.modes.guessCountry.description}</span>
      <ActionLabel isLoading={loadingModeId === countryGuessModeId} label={gameText.modes.startAction} />
    </Card>
  </>
);

// Drugi korak: vse kategorije sklopa skupaj ali samo ena
const CategoryList = ({
  topic,
  loadingModeId,
  onSelectCategory,
  studyStyle,
  onStudyStyleChange,
}: {
  topic: CurriculumTopic;
  loadingModeId: string | null;
  onSelectCategory: TopicPickerProps['onSelectCategory'];
  studyStyle: StudyStyle;
  onStudyStyleChange: (style: StudyStyle) => void;
}) => (
  <>
    <StudyStyleSwitch value={studyStyle} onChange={onStudyStyleChange} />
    <Card onClick={() => onSelectCategory(topic, null)}>
      <span className={styles.icon}>{gameText.topics.allCategoriesIcon}</span>
      <span className={styles.title}>{gameText.topics.allCategories}</span>
      <span className={styles.description}>{gameText.topics.allCategoriesDescription}</span>
      <ActionLabel isLoading={loadingModeId === modeId(topic, null, studyStyle)} label={gameText.modes.startAction} />
    </Card>
    {topic.categories.map(({ category, questionCount }) => (
      <Card key={category} onClick={() => onSelectCategory(topic, category)}>
        <span className={styles.icon}>{gameText.categories[category].icon}</span>
        <span className={styles.title}>{gameText.categories[category].name}</span>
        <span className={styles.description}>{gameText.topics.questionCount(questionCount)}</span>
        <ActionLabel
          isLoading={loadingModeId === modeId(topic, category, studyStyle)}
          label={gameText.modes.startAction}
        />
      </Card>
    ))}
  </>
);

const TopicPicker = ({ selectedTopic, onSelectCategory, studyStyle, onStudyStyleChange, ...props }: TopicPickerProps) =>
  selectedTopic ? (
    <CategoryList
      topic={selectedTopic}
      loadingModeId={props.loadingModeId}
      onSelectCategory={onSelectCategory}
      studyStyle={studyStyle}
      onStudyStyleChange={onStudyStyleChange}
    />
  ) : (
    <TopicList {...props} />
  );

export default TopicPicker;
