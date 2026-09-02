import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { QuizRunner } from "@/components/QuizRunner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchRoomByPin, submitRoomScore, joinRoom, fetchJoinStatus } from "@/lib/api";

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
  const [confirmed, setConfirmed] = useState(false);
  const [joinStatus, setJoinStatus] = useState<"idle" | "pending" | "approved" | "rejected" | "inactive">("idle");
  const [busy, setBusy] = useState(false);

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

  async function handleJoin(playerName: string) {
    if (playerName.trim().length < 2) {
      toast.error("Please enter a valid name");
      return;
    }
    setBusy(true);
    try {
      const res = await joinRoom(pin, playerName.trim());
      if (res.status === "approved") {
        setConfirmed(true);
        setJoinStatus("approved");
      } else {
        setJoinStatus("pending");
      }
    } catch (err: any) {
      toast.error(err.message ?? "Failed to join room");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (search.name && joinStatus === "idle") {
      handleJoin(search.name);
    }
  }, [search.name, joinStatus]);

  useEffect(() => {
    if (joinStatus !== "pending") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetchJoinStatus(pin, name);
        if (res.status === "approved") {
          setConfirmed(true);
          setJoinStatus("approved");
          clearInterval(interval);
        } else if (res.status === "rejected") {
          setJoinStatus("rejected");
          clearInterval(interval);
        } else if (res.status === "inactive") {
          setJoinStatus("inactive");
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Error checking join status:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [joinStatus, pin, name]);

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
    <div className="flex-1">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10">
        {isLoading && <p className="text-center text-muted-foreground">Finding your room…</p>}
        {!isLoading && !data && (
          <p className="text-center text-muted-foreground">
            No active game found for PIN {pin}. Ask your host for a new PIN.
          </p>
        )}
        {data && !confirmed && (
          <>
            {joinStatus === "pending" && (
              <Card className="mx-auto max-w-md shadow-[var(--shadow-soft)] border-yellow-500/20 bg-yellow-50/50 dark:bg-yellow-950/10">
                <CardHeader className="text-center">
                  <Loader2 className="animate-spin size-10 mx-auto text-yellow-500" />
                  <CardTitle className="font-display text-xl mt-4">Waiting for Host Approval</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-center">
                  <p className="text-muted-foreground">
                    Hey <span className="font-semibold text-foreground">{name}</span>, the host of room <span className="font-semibold text-foreground">{pin}</span> is reviewing your request to enter.
                  </p>
                  <p className="text-xs text-muted-foreground animate-pulse">
                    You will automatically enter the game once the host approves.
                  </p>
                  <Button variant="outline" className="w-full" onClick={() => setJoinStatus("idle")}>
                    Cancel request
                  </Button>
                </CardContent>
              </Card>
            )}

            {joinStatus === "rejected" && (
              <Card className="mx-auto max-w-md shadow-[var(--shadow-soft)] border-red-500/20 bg-red-50/50 dark:bg-red-950/10">
                <CardHeader className="text-center">
                  <XCircle className="size-10 mx-auto text-red-500" />
                  <CardTitle className="font-display text-xl mt-4">Access Denied</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-center">
                  <p className="text-muted-foreground">
                    The host has rejected your request to join room <span className="font-semibold text-foreground">{pin}</span>.
                  </p>
                  <Button className="w-full" onClick={() => setJoinStatus("idle")}>
                    Try another name
                  </Button>
                </CardContent>
              </Card>
            )}

            {joinStatus === "inactive" && (
              <Card className="mx-auto max-w-md shadow-[var(--shadow-soft)] border-muted bg-muted/20">
                <CardHeader className="text-center">
                  <XCircle className="size-10 mx-auto text-muted-foreground" />
                  <CardTitle className="font-display text-xl mt-4">Room Inactive</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-center">
                  <p className="text-muted-foreground">
                    This room has been deactivated by the host.
                  </p>
                  <Button className="w-full" onClick={() => setJoinStatus("idle")}>
                    Go Back
                  </Button>
                </CardContent>
              </Card>
            )}

            {joinStatus === "idle" && (
              <Card className="mx-auto max-w-md shadow-[var(--shadow-soft)]">
                <CardHeader>
                  <CardTitle className="font-display text-xl">Joining room {pin}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleJoin(name);
                    }}
                    className="space-y-3"
                  >
                    <Label htmlFor="player-name">Your name</Label>
                    <Input
                      id="player-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      required
                    />
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={busy || name.trim().length < 2}
                    >
                      {busy ? "Sending request…" : "Start playing"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </>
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
