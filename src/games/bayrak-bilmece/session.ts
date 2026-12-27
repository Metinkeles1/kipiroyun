import { QuizSession } from "../quiz.ts";
import { createQuestion, type Question } from "./rules.ts";

export class Session extends QuizSession<Question, string> {
  protected ask(random: () => number, index: number, recent: readonly string[]) {
    return createQuestion(random, index, recent);
  }

  protected idOf({ options, correct }: Question) {
    return options[correct].code;
  }
}
