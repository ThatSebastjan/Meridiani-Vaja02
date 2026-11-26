import {
  checkQuestionAnswer as checkApiQuestionAnswer,
  getQuestionsForTopic as getApiQuestionsForTopic,
  getTopics as getApiTopics,
} from "../api/apiQuestionsService";
import {
  checkMockQuestionAnswer,
  getMockQuestionsForTopic,
  getMockTopics,
} from "../api/mockQuestions";
import type {
  CheckQuestionAnswer,
  CurriculumTheme,
  Question,
  QuestionAnswerFeedback,
  QuestionSelection,
} from "../api/types";

const service = process.env.NEXT_PUBLIC_USE_MOCK_QUESTIONS === "true"
  ? {
      checkQuestionAnswer: checkMockQuestionAnswer,
      getQuestionsForTopic: getMockQuestionsForTopic,
      getTopics: getMockTopics,
    }
  : {
      checkQuestionAnswer: checkApiQuestionAnswer,
      getQuestionsForTopic: getApiQuestionsForTopic,
      getTopics: getApiTopics,
    };

export const checkQuestionAnswer = (
  answer: CheckQuestionAnswer,
): Promise<QuestionAnswerFeedback> => service.checkQuestionAnswer(answer);

export const getTopics = (): Promise<CurriculumTheme[]> => service.getTopics();

export const getQuestionsForTopic = (
  selection: QuestionSelection,
): Promise<Question[]> => service.getQuestionsForTopic(selection);
