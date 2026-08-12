import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { QuizRunner } from "@/components/QuizRunner";
import { supabase } from "@/integrations/supabase/client";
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
      const { data: quiz, error } = await supabase
        .from("quizzes")
        .select("title, timer_seconds, questions(prompt, option_a, option_b, option_c, option_d, correct_option, position)")
        .eq("id", quizId)
        .maybeSingle();
      if (error) throw error;
      if (!quiz) return null;
      return {
        title: quiz.title,
        timer_seconds: quiz.timer_seconds,
        questions: [...(quiz.questions ?? [])].sort((a, b) => a.position - b.position),
      };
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
