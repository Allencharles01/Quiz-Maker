import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { QuizRunner } from "@/components/QuizRunner";
import { fetchQuiz } from "@/lib/api";
import { getLocalQuizzes } from "@/lib/local-quizzes";

export const Route = createFileRoute("/quizzes/$quizId")({
  head: () => ({
    meta: [
      { title: "Play a Quiz — QuizMaker" },
      { name: "description", content: "Answer timed questions and see your score instantly." },
      { property: "og:title", content: "Play a Quiz — QuizMaker" },
      { property: "og:description", content: "Timed multiple choice questions, instant scoring." },
    ],
  }),
  component: PlayQuizPage,
});

function PlayQuizPage() {
  const { quizId } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      const local = getLocalQuizzes().find((q) => q.id === quizId);
      if (local) {
        return {
          title: local.title,
          timer_seconds: local.timer_seconds,
          questions: local.questions,
        };
      }
      
      try {
        const quiz = await fetchQuiz(quizId);
        if (!quiz) return null;

        // Map API camelCase questions to QuizRunner snake_case format
        const questions = (quiz.questions ?? []).map((q) => ({
          prompt: q.prompt,
          option_a: q.optionA ?? (q as any).option_a,
          option_b: q.optionB ?? (q as any).option_b,
          option_c: q.optionC ?? (q as any).option_c,
          option_d: q.optionD ?? (q as any).option_d,
          correct_option: q.correctOption ?? (q as any).correct_option,
        }));

        return {
          title: quiz.title,
          timer_seconds: quiz.timerSeconds,
          questions,
        };
      } catch (err) {
        console.error("Error fetching quiz:", err);
        return null;
      }
    },
  });

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10">
        {isLoading && <p className="text-center text-muted-foreground">Loading quiz…</p>}
        {!isLoading && !data && (
          <p className="text-center text-muted-foreground">This quiz is no longer available.</p>
        )}
        {data && (
          <>
            <h1 className="mb-6 text-center font-display text-3xl font-bold">{data.title}</h1>
            <QuizRunner
              title={data.title}
              questions={data.questions}
              timerSeconds={data.timer_seconds}
            />
          </>
        )}
      </main>
    </div>
  );
}
