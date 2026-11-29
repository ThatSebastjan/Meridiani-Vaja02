'use client';

import { ClimateChart, PopulationPyramid, SoilProfile } from '@meridiani/components';
import styles from './QuestionMedia.module.css';
import type { QuestionMedia as QuestionMediaData } from '@/api/types';
import { gameText } from './gameText';

type QuestionMediaProps = {
  media: QuestionMediaData;
  isAnswered: boolean;
  // Kraj klimograma, ki ga strežnik razkrije po odgovoru
  revealedPlace?: string;
};

// Gradivo ob vprašanju z izbiro; odgovor (kraj, oznaka horizonta) se pokaže šele po oddaji
const QuestionMedia = ({ media, isAnswered, revealedPlace }: QuestionMediaProps) => {
  switch (media.type) {
    case 'climateChart':
      return (
        <ClimateChart
          temperature={media.temperature}
          precipitation={media.precipitation}
          place={isAnswered ? revealedPlace : undefined}
          monthLabels={[...gameText.media.months]}
        />
      );
    case 'soilProfile':
      return <SoilProfile horizons={media.horizons} highlighted={media.highlighted} hideHighlightedCode={!isAnswered} />;
    case 'populationPyramid':
      return (
        <PopulationPyramid
          groups={media.groups}
          maleLabel={gameText.media.maleLabel}
          femaleLabel={gameText.media.femaleLabel}
        />
      );
    case 'mapHighlight':
      // Območje je označeno na samem zemljevidu, tu je samo opomba
      return <p className={styles.note}>{gameText.media.mapHighlightNote}</p>;
  }
};

export default QuestionMedia;
