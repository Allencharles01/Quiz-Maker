import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, PlusCircle, UserPlus, Copy, Users } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({
    meta: [
      { title: "Your Dashboard — QuizMaker" },
      {
        name: "description",
        content: "Create quizzes, invite players with a room PIN and review your saved quizzes.",
      },
      { property: "og:title", content: "Your Dashboard — QuizMaker" },
      { property: "og:description", content: "Your quizzes, your rooms, your stats." },
    ],
  }),
  component: DashboardPage,
});

function randomPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function DashboardPage() {
  const { user, firstName, loading } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"count" | "pin" | "share">("count");
  const [count, setCount] = useState("4");
  const [pin, setPin] = useState("");
  const [quizId, setQuizId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data: quizzes = [], refetch } = useQuery({
    queryKey: ["my-quizzes", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("id, title, description, timer_seconds, is_public, created_at, questions(count)")
        .eq("owner_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ["my-rooms", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("game_rooms")
        .select("id, pin, max_players, is_active, quizzes(title), game_players(count)")
        .eq("host_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function createRoom(desiredPin: string) {
    if (!user) return;
    if (!quizId) {
      toast.error("Pick which quiz this room will play");
      return;
    }
    setBusy(true);
    let finalPin = desiredPin;
    if (finalPin) {
      const { data: clash } = await supabase
        .from("game_rooms")
        .select("id")
        .eq("pin", finalPin)
        .eq("is_active", true)
        .maybeSingle();
      if (clash) {
        setBusy(false);
        toast.error("That PIN is already used by an active game. Try another one.");
        return;
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const candidate = randomPin();
        const { data: clash } = await supabase
          .from("game_rooms")
          .select("id")
          .eq("pin", candidate)
          .maybeSingle();
        if (!clash) {
          finalPin = candidate;
          break;
        }
      }
    }

    const { error } = await supabase.from("game_rooms").insert({
      pin: finalPin,
      quiz_id: quizId,
      host_id: user.id,
      max_players: Number(count) || 4,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPin(finalPin);
    setStep("share");
  }

  function shareInvite() {
    const message = `✨ Quiz Room Invitation

${firstName} has created a Quiz Room! 🎯

🔑 Room PIN: ${pin}

To join:

Click "Join Room"
Enter the Room PIN
Enter your name
Get ready to play! 🏆

Good luck & have fun! 🎉`;
    navigator.clipboard.writeText(message);
    toast.success("Invitation copied — paste it to your friends!");
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome back, {firstName}</h1>
        <p className="mt-2 text-muted-foreground">
          Build a quiz, invite players to a room, or check how your games are going.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            to="/quizzes/new"
            className="group aspect-square rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
          >
            <PlusCircle className="size-8 text-primary" />
            <p className="mt-4 font-display text-xl font-bold">Create Quiz</p>
            <p className="mt-1 text-sm text-muted-foreground">Add questions, options and a timer.</p>
          </Link>
          <button
            onClick={() => {
              setStep("count");
              setPin("");
              setOpen(true);
            }}
            className="aspect-square rounded-2xl border border-border bg-card p-6 text-left shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
          >
            <UserPlus className="size-8 text-primary" />
            <p className="mt-4 font-display text-xl font-bold">Add Players</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a room PIN and invite friends.
            </p>
          </button>
          <Link
            to="/dashboard/stats"
            className="aspect-square rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
          >
            <BarChart3 className="size-8 text-primary" />
            <p className="mt-4 font-display text-xl font-bold">See Stats</p>
            <p className="mt-1 text-sm text-muted-foreground">Charts of quizzes and answers.</p>
          </Link>
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">Your quizzes</h2>
          {quizzes.length === 0 ? (
            <p className="mt-2 text-muted-foreground">
              No saved quizzes yet — create your first one.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {quizzes.map((quiz) => (
                <Card key={quiz.id} className="shadow-[var(--shadow-soft)]">
                  <CardHeader>
                    <CardTitle className="font-display text-lg">{quiz.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{quiz.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {quiz.questions?.[0]?.count ?? 0} questions · {quiz.timer_seconds}s each ·{" "}
                      {quiz.is_public ? "Public" : "Private"}
                    </p>
                    <div className="flex gap-2">
                      <Button asChild size="sm" className="flex-1">
                        <Link to="/quizzes/$quizId" params={{ quizId: quiz.id }}>
                          Play
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await supabase.from("quizzes").delete().eq("id", quiz.id);
                          refetch();
                          toast.success("Quiz deleted");
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {rooms.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-bold">Your rooms</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => (
                <Card key={room.id} className="shadow-[var(--shadow-soft)]">
                  <CardHeader>
                    <CardTitle className="font-display text-lg">PIN {room.pin}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    <p>{room.quizzes?.title}</p>
                    <p className="flex items-center gap-2">
                      <Users className="size-4" /> {room.game_players?.[0]?.count ?? 0} /{" "}
                      {room.max_players} players
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPin(room.pin);
                        shareInvite();
                      }}
                    >
                      <Copy /> Copy invite
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {step === "count"
                ? "Add players"
                : step === "pin"
                  ? "Choose a Room PIN"
                  : "Room is ready!"}
            </DialogTitle>
            <DialogDescription>
              {step === "count"
                ? "How many players do you want in this quiz?"
                : step === "pin"
                  ? "Enter a 6 digit PIN, or let us generate a free one."
                  : "Share the invite with your friends."}
            </DialogDescription>
          </DialogHeader>

          {step === "count" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="players">Number of players</Label>
                <Input
                  id="players"
                  inputMode="numeric"
                  value={count}
                  onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <div className="space-y-2">
                <Label>Quiz to play</Label>
                <Select value={quizId} onValueChange={setQuizId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select one of your quizzes" />
                  </SelectTrigger>
                  <SelectContent>
                    {quizzes.map((q) => (
                      <SelectItem key={q.id} value={q.id}>
                        {q.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={() => setStep("pin")}>
                Continue
              </Button>
            </div>
          )}

          {step === "pin" && (
            <div className="space-y-3">
              <Label htmlFor="room-pin">6 Digit Room PIN</Label>
              <Input
                id="room-pin"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className="text-center font-display text-2xl tracking-[0.4em]"
                placeholder="123456"
              />
              <Button
                className="w-full"
                disabled={busy || pin.length !== 6}
                onClick={() => createRoom(pin)}
              >
                Use this PIN
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => createRoom("")}
              >
                Generate a free PIN for me
              </Button>
            </div>
          )}

          {step === "share" && (
            <div className="space-y-4 text-center">
              <p className="font-display text-4xl font-bold tracking-[0.3em] text-primary">{pin}</p>
              <Button className="w-full" onClick={shareInvite}>
                <Copy /> Copy invitation message
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
