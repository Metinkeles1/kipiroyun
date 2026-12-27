import { QuizSession } from "../quiz.ts";
import { createQuestion, type Question } from "./rules.ts";

export class Session extends QuizSession<Question, number> {
  protected ask(random: () => number, index: number, recent: readonly number[]) {
    return createQuestion(random, index, recent);
  }

  protected idOf({ options, correct }: Question) {
    return options[correct];
  }
}
