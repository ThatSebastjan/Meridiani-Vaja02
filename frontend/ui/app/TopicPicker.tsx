'use client';

import { Card } from '@meridiani/components';
import type { CurriculumTheme, CurriculumTopic, QuestionCategory } from '@/api/types';
import { gameText } from './gameText';
import styles from './TopicPicker.module.css';

type TopicPickerProps = {
  themes: CurriculumTheme[] | null;
  selectedTopic: CurriculumTopic | null;
  loadingModeId: string | null;
  onSelectTopic: (topic: CurriculumTopic) => void;
  onSelectCategory: (topic: CurriculumTopic, category: QuestionCategory | null) => void;
  onSelectCountryGuess: () => void;
  countryGuessModeId: string;
};

const modeId = (topic: CurriculumTopic, category: QuestionCategory | null) => `${topic.id}:${category ?? 'all'}`;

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
}: Omit<TopicPickerProps, 'selectedTopic' | 'onSelectCategory'>) => (
  <>
    {themes === null && <p className={styles.status}>{gameText.topics.loading}</p>}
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
}: {
  topic: CurriculumTopic;
  loadingModeId: string | null;
  onSelectCategory: TopicPickerProps['onSelectCategory'];
}) => (
  <>
    <Card onClick={() => onSelectCategory(topic, null)}>
      <span className={styles.icon}>{gameText.topics.allCategoriesIcon}</span>
      <span className={styles.title}>{gameText.topics.allCategories}</span>
      <span className={styles.description}>{gameText.topics.allCategoriesDescription}</span>
      <ActionLabel isLoading={loadingModeId === modeId(topic, null)} label={gameText.modes.startAction} />
    </Card>
    {topic.categories.map(({ category, questionCount }) => (
      <Card key={category} onClick={() => onSelectCategory(topic, category)}>
        <span className={styles.icon}>{gameText.categories[category].icon}</span>
        <span className={styles.title}>{gameText.categories[category].name}</span>
        <span className={styles.description}>{gameText.topics.questionCount(questionCount)}</span>
        <ActionLabel isLoading={loadingModeId === modeId(topic, category)} label={gameText.modes.startAction} />
      </Card>
    ))}
  </>
);

const TopicPicker = ({ selectedTopic, onSelectCategory, ...props }: TopicPickerProps) =>
  selectedTopic ? (
    <CategoryList topic={selectedTopic} loadingModeId={props.loadingModeId} onSelectCategory={onSelectCategory} />
  ) : (
    <TopicList {...props} />
  );

export default TopicPicker;
