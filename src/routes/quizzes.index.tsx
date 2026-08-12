import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Play, Clock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { getLocalQuizzes } from "@/lib/local-quizzes";

export const Route = createFileRoute("/quizzes/")({
  head: () => ({
    meta: [
      { title: "Browse Quizzes — QuizMaker" },
      {
        name: "description",
        content:
          "Play ready-made quizzes on geography, science, movies and tech, or create your own quiz in minutes.",
      },
      { property: "og:title", content: "Browse Quizzes — QuizMaker" },
      {
        property: "og:description",
        content: "Ready-made quizzes across many topics plus a builder for your own.",
      },
    ],
  }),
  component: QuizzesPage,
});

function QuizzesPage() {
  const { data: quizzes = [] } = useQuery({
    queryKey: ["public-quizzes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("id, title, description, topic, timer_seconds, questions(count)")
        .eq("is_public", true)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: guestQuizzes = [] } = useQuery({
    queryKey: ["guest-quizzes"],
    queryFn: async () => getLocalQuizzes(),
  });

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">Quizzes</h1>
            <p className="mt-2 text-muted-foreground">
              Pick a quiz to play, or build your own from scratch.
            </p>
          </div>
          <Button asChild size="lg">
            <Link to="/quizzes/new">
              <Plus /> Create a New Quiz
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} className="flex flex-col shadow-[var(--shadow-soft)]">
              <CardHeader>
                {quiz.topic && <Badge variant="secondary">{quiz.topic}</Badge>}
                <CardTitle className="font-display text-lg">{quiz.title}</CardTitle>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <p className="text-sm text-muted-foreground">{quiz.description}</p>
                <p className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" /> {quiz.timer_seconds}s per question
                  </span>
                  <span>{quiz.questions?.[0]?.count ?? 0} questions</span>
                </p>
                <Button asChild className="w-full">
                  <Link to="/quizzes/$quizId" params={{ quizId: quiz.id }}>
                    <Play /> Play
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {guestQuizzes.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-bold">Your session quizzes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              These are stored only in this browser session and disappear when you close the app or
              after 6 hours. Log in to keep them forever.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guestQuizzes.map((quiz) => (
                <Card key={quiz.id} className="shadow-[var(--shadow-soft)]">
                  <CardHeader>
                    <Badge variant="outline">Session only</Badge>
                    <CardTitle className="font-display text-lg">{quiz.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{quiz.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {quiz.questions.length} questions · {quiz.timer_seconds}s each
                    </p>
                    <Button asChild variant="secondary" className="w-full">
                      <Link to="/quizzes/$quizId" params={{ quizId: quiz.id }}>
                        <Play /> Play
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
