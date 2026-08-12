import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Timer, Users, Trophy } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuizMaker — Create and Host Live Quizzes" },
      {
        name: "description",
        content:
          "QuizMaker lets you build multiple choice quizzes, set a timer per question and host live rooms your friends join with a 6 digit PIN.",
      },
      { property: "og:title", content: "QuizMaker — Create and Host Live Quizzes" },
      {
        property: "og:description",
        content: "Build a quiz, share a room PIN and play live with friends.",
      },
    ],
  }),
  component: Index,
});

const features = [
  { icon: Sparkles, title: "Build in minutes", text: "Title, questions, four options, done." },
  { icon: Timer, title: "Timed rounds", text: "Choose 5, 10, 15 or 30 seconds per question." },
  { icon: Users, title: "Room PINs", text: "Friends join instantly with a 6 digit PIN." },
  { icon: Trophy, title: "Live scoring", text: "Track correct answers and player rankings." },
];

function Index() {
  useEffect(() => {
    supabase
      .from("site_visits")
      .insert({ kind: "visit" })
      .then(() => {});
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="rounded-3xl p-8 shadow-[var(--shadow-soft)] sm:p-14" style={{ background: "var(--gradient-hero)" }}>
            <p className="font-display text-sm tracking-[0.3em] text-brand-6 uppercase">
              Quiz nights, sorted
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl leading-tight font-bold text-brand-6 sm:text-6xl">
              Create a quiz. Share a PIN. Play together.
            </h1>
            <p className="mt-4 max-w-xl text-brand-6/80">
              QuizMaker is the fastest way to turn your questions into a live game — with timers,
              scores and rankings for everyone you invite.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/quizzes/new">Create a quiz</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/quizzes">Browse quizzes</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => (
              <Card key={title} className="shadow-[var(--shadow-soft)]">
                <CardHeader>
                  <Icon className="size-7 text-primary" />
                  <CardTitle className="font-display text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Not logged in? Your quizzes stay for this session only (up to 6 hours).{" "}
            <Link to="/auth" className="text-primary underline underline-offset-4">
              Log in to save them
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
