'use client';

import { ClimateChart, SoilProfile } from '@meridiani/components';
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
    default:
      return null;
  }
};

export default QuestionMedia;
