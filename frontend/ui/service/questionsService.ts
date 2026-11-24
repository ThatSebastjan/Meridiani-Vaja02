import {
  checkQuestionAnswer as checkApiQuestionAnswer,
  getQuestionsForType as getApiQuestionsForType,
} from "../api/apiQuestionsService";
import {
  checkMockQuestionAnswer,
  getMockQuestionsForType,
} from "../api/mockQuestions";
import type {
  CheckQuestionAnswer,
  Question,
  QuestionAnswerFeedback,
  QuestionType,
} from "../api/types";

const service = process.env.NEXT_PUBLIC_USE_MOCK_QUESTIONS === "true"
  ? {
      checkQuestionAnswer: checkMockQuestionAnswer,
      getQuestionsForType: getMockQuestionsForType,
    }
  : {
      checkQuestionAnswer: checkApiQuestionAnswer,
      getQuestionsForType: getApiQuestionsForType,
    };

export const checkQuestionAnswer = (
  answer: CheckQuestionAnswer,
): Promise<QuestionAnswerFeedback> => service.checkQuestionAnswer(answer);

export const getQuestionsForType = (
  type: QuestionType,
): Promise<Question[]> => service.getQuestionsForType(type);
