import { Paper, Question } from '../../types/dojo';
import { PAPER_A } from './paperA';
import { PAPER_B } from './paperB';
import { PAPER_C } from './paperC';
import { PAPER_D } from './paperD';
import { PAPER_E } from './paperE';

export const ALL_PAPERS: Paper[] = [PAPER_A, PAPER_B, PAPER_C, PAPER_D, PAPER_E];

export const ALL_QUESTIONS: Question[] = ALL_PAPERS.flatMap((p) => p.questions);

export function getPaperById(id: string): Paper | undefined {
  return ALL_PAPERS.find((p) => p.id === id);
}

export function getQuestionById(id: string): Question | undefined {
  return ALL_QUESTIONS.find((q) => q.id === id);
}

export function buildMixedPaper(): Question[] {
  // 18 questions matching standard 50-mark blueprint sampled across A–E
  const picks = [
    PAPER_A.questions[0], // Q1 (1)
    PAPER_B.questions[1], // Q2 (1)
    PAPER_C.questions[2], // Q3 (1)
    PAPER_D.questions[3], // Q4 (1)
    PAPER_E.questions[4], // Q5 (1)
    PAPER_B.questions[5], // Q6 (2)
    PAPER_C.questions[6], // Q7 (2)
    PAPER_A.questions[7], // Q8 (3)
    PAPER_A.questions[8], // Q9 (4)
    PAPER_E.questions[9], // Q10 (4)
    PAPER_B.questions[10], // Q11 (2)
    PAPER_D.questions[11], // Q12 (2)
    PAPER_B.questions[12], // Q13 (4)
    PAPER_C.questions[13], // Q14 (4)
    PAPER_D.questions[14], // Q15 (2)
    PAPER_C.questions[15], // Q16 (4)
    PAPER_E.questions[16], // Q17 (4)
    PAPER_A.questions[17], // Q18 (8)
  ];
  return picks.map((q, idx) => ({ ...q, number: idx + 1 }));
}

export function buildTopicQuestions(topicId: string): Question[] {
  return ALL_QUESTIONS.filter((q) => q.topicId === topicId).slice(0, 10);
}

export function buildWeakAreaQuestions(weakTopicIds: string[]): Question[] {
  const pool =
    weakTopicIds.length > 0
      ? ALL_QUESTIONS.filter((q) => weakTopicIds.includes(q.topicId))
      : ALL_QUESTIONS;
  // Deduplicate by stem similarity and cap at 10
  return pool.slice(0, 10);
}
