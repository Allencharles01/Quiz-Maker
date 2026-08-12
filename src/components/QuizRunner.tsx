import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, X, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export type RunnerQuestion = {
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
};

const LETTERS = ["A", "B", "C", "D"] as const;

export function QuizRunner({
  title,
  questions,
  timerSeconds,
  playerName,
  onFinish,
}: {
  title: string;
  questions: RunnerQuestion[];
  timerSeconds: number;
  playerName?: string;
  onFinish?: (result: { score: number; correct: number; incorrect: number }) => void;
}) {
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(timerSeconds);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [done, setDone] = useState(false);

  const question = questions[index];

  useEffect(() => {
    if (done || picked) return;
    if (left <= 0) {
      setPicked("timeout");
      setIncorrect((n) => n + 1);
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, picked, done]);

  function choose(letter: string) {
    if (picked) return;
    setPicked(letter);
    if (question && letter === question.correct_option) setCorrect((n) => n + 1);
    else setIncorrect((n) => n + 1);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      const score = correct * 100;
      onFinish?.({ score, correct, incorrect });
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setLeft(timerSeconds);
  }

  if (done || !question) {
    return (
      <Card className="mx-auto max-w-lg text-center shadow-[var(--shadow-soft)]">
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            <Trophy className="mx-auto mb-2 size-8 text-primary" />
            {playerName ? `Nice work, ${playerName}!` : "Quiz complete!"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="font-display text-4xl font-bold text-primary">{correct * 100} pts</p>
          <p className="text-muted-foreground">
            {correct} correct · {incorrect} incorrect out of {questions.length}
          </p>
          <Button asChild className="mt-2">
            <Link to="/quizzes">Back to quizzes</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {title} · Question {index + 1} of {questions.length}
        </p>
        <span className="rounded-full bg-primary px-3 py-1 font-display text-sm font-bold text-primary-foreground">
          {Math.max(left, 0)}s
        </span>
      </div>
      <Progress value={((index + (picked ? 1 : 0)) / questions.length) * 100} />

      <Card className="shadow-[var(--shadow-soft)]">
        <CardHeader>
          <CardTitle className="font-display text-xl leading-snug">{question.prompt}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {LETTERS.map((letter) => {
            const value = question[`option_${letter.toLowerCase()}` as keyof RunnerQuestion];
            const isCorrect = picked && letter === question.correct_option;
            const isWrongPick = picked === letter && letter !== question.correct_option;
            return (
              <Button
                key={letter}
                variant={isCorrect ? "default" : isWrongPick ? "destructive" : "outline"}
                className="h-auto justify-start whitespace-normal py-3 text-left"
                onClick={() => choose(letter)}
                disabled={Boolean(picked)}
              >
                <span className="mr-2 font-display font-bold">{letter}</span>
                {value as string}
                {isCorrect && <Check className="ml-auto" />}
                {isWrongPick && <X className="ml-auto" />}
              </Button>
            );
          })}
        </CardContent>
      </Card>

      {picked && (
        <Button className="w-full" onClick={next}>
          {index + 1 >= questions.length ? "See results" : "Next question"}
        </Button>
      )}
    </div>
  );
}
