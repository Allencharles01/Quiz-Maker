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
import { supabase } from "@/integrations/supabase/client";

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
      const { data: room, error } = await supabase
        .from("game_rooms")
        .select(
          "id, pin, quizzes(title, timer_seconds, questions(prompt, option_a, option_b, option_c, option_d, correct_option, position))",
        )
        .eq("pin", pin)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      if (!room?.quizzes) return null;
      return {
        roomId: room.id,
        title: room.quizzes.title,
        timer: room.quizzes.timer_seconds,
        questions: [...(room.quizzes.questions ?? [])].sort((a, b) => a.position - b.position),
      };
    },
  });

  async function saveResult(result: { score: number; correct: number; incorrect: number }) {
    if (!data) return;
    await supabase.from("game_players").insert({
      room_id: data.roomId,
      name: name.trim() || "Player",
      score: result.score,
      correct_count: result.correct,
      incorrect_count: result.incorrect,
    });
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
