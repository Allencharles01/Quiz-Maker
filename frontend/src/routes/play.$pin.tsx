import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Navbar } from "@/components/Navbar";
import { QuizRunner } from "@/components/QuizRunner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchRoomByPin, submitRoomScore } from "@/lib/api";

export const Route = createFileRoute("/play/$pin")({
  validateSearch: z.object({ name: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Live Quiz Room — QuizMaker" },
      { name: "description", content: "Join a live QuizMaker room with a 6 digit PIN and play." },
      { property: "og:title", content: "Live Quiz Room — QuizMaker" },
      { property: "og:description", content: "Enter a room PIN, add your name and play." },
    ],
  }),
  component: PlayRoomPage,
});

function PlayRoomPage() {
  const { pin } = Route.useParams();
  const search = Route.useSearch();
  const [name, setName] = useState(search.name ?? "");
  const [confirmed, setConfirmed] = useState(Boolean(search.name));

  const { data, isLoading } = useQuery({
    queryKey: ["room", pin],
    queryFn: async () => {
      try {
        const room = await fetchRoomByPin(pin);
        if (!room || !room.quizId || typeof room.quizId !== "object") return null;

        const quiz = room.quizId;
        const questions = (quiz.questions ?? []).map((q: any) => ({
          prompt: q.prompt,
          option_a: q.optionA ?? q.option_a,
          option_b: q.optionB ?? q.option_b,
          option_c: q.optionC ?? q.option_c,
          option_d: q.optionD ?? q.option_d,
          correct_option: q.correctOption ?? q.correct_option,
        }));

        return {
          roomId: room._id,
          title: quiz.title,
          timer: quiz.timerSeconds ?? 15,
          questions,
        };
      } catch (err) {
        console.error("Error fetching room:", err);
        return null;
      }
    },
  });

  async function saveResult(result: { score: number; correct: number; incorrect: number }) {
    if (!data) return;
    try {
      await submitRoomScore(pin, {
        name: name.trim() || "Player",
        score: result.score,
        correctCount: result.correct,
        incorrectCount: result.incorrect,
      });
    } catch (err) {
      console.error("Error saving score:", err);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10">
        {isLoading && <p className="text-center text-muted-foreground">Finding your room…</p>}
        {!isLoading && !data && (
          <p className="text-center text-muted-foreground">
            No active game found for PIN {pin}. Ask your host for a new PIN.
          </p>
        )}
        {data && !confirmed && (
          <Card className="mx-auto max-w-md shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="font-display text-xl">Joining room {pin}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="player-name">Your name</Label>
              <Input
                id="player-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />
              <Button
                className="w-full"
                onClick={() => setConfirmed(name.trim().length >= 2)}
                disabled={name.trim().length < 2}
              >
                Start playing
              </Button>
            </CardContent>
          </Card>
        )}
        {data && confirmed && (
          <QuizRunner
            title={data.title}
            questions={data.questions}
            timerSeconds={data.timer}
            playerName={name}
            onFinish={saveResult}
          />
        )}
      </main>
    </div>
  );
}
