import { createFileRoute } from "@tanstack/react-router";
import { QuizBuilder } from "@/components/QuizBuilder";
import { Navbar } from "@/components/Navbar";

export const Route = createFileRoute("/quizzes/new")({
  head: () => ({
    meta: [
      { title: "Create a New Quiz — QuizMaker" },
      {
        name: "description",
        content:
          "Build a quiz question by question, add four options, pick the right answer and set a timer.",
      },
      { property: "og:title", content: "Create a New Quiz — QuizMaker" },
      {
        property: "og:description",
        content: "Build a live quiz in minutes and share a 6 digit room PIN with friends.",
      },
    ],
  }),
  component: NewQuizPage,
});

function NewQuizPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Create a new quiz</h1>
        <p className="mt-2 text-muted-foreground">
          Add as many questions as you like, then publish and choose a per-question timer.
        </p>
        <div className="mt-8">
          <QuizBuilder />
        </div>
      </main>
    </div>
  );
}
