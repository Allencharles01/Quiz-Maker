import { useState, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Sparkles, Timer, Users, Trophy, Gamepad2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { fetchRoomByPin } from "@/lib/api";
import { useAuth } from "@/lib/use-auth";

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

function InlineJoinForm() {
  const [step, setStep] = useState<"pin" | "name">("pin");
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function checkPin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      toast.error("Enter a valid 6 digit PIN");
      return;
    }
    setBusy(true);
    try {
      const room = await fetchRoomByPin(pin);
      if (!room) {
        toast.error("No active game found with that PIN");
        return;
      }
      setStep("name");
    } catch (err) {
      toast.error("No active game found with that PIN");
    } finally {
      setBusy(false);
    }
  }

  function enterGame(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Please enter your name (min 2 characters)");
      return;
    }
    navigate({
      to: "/play/$pin",
      params: { pin },
      search: { name: name.trim() },
    });
  }

  if (step === "pin") {
    return (
      <form onSubmit={checkPin} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="inline-pin" className="text-xs font-semibold text-muted-foreground">
            Room PIN
          </Label>
          <Input
            id="inline-pin"
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            className="text-center font-display text-xl tracking-[0.4em] h-11"
          />
        </div>
        <Button
          type="submit"
          className="w-full h-11 cursor-pointer font-semibold"
          disabled={busy || pin.length !== 6}
        >
          {busy ? "Checking..." : "Join Room"}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={enterGame} className="space-y-3 animate-fade-in">
      <div className="space-y-1">
        <Label htmlFor="inline-name" className="text-xs font-semibold text-muted-foreground">
          Your Screen Name
        </Label>
        <Input
          id="inline-name"
          placeholder="Enter your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11"
          autoFocus
        />
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 h-11 cursor-pointer"
          onClick={() => {
            setStep("pin");
            setName("");
          }}
        >
          Back
        </Button>
        <Button
          type="submit"
          className="flex-[2] h-11 cursor-pointer font-semibold"
          disabled={name.trim().length < 2}
        >
          Let's Play!
        </Button>
      </div>
    </form>
  );
}

function Index() {
  const { user } = useAuth();

  useEffect(() => {
    fetch("http://localhost:5000/api/visits", { method: "POST" }).catch(() => {});
  }, []);

  return (
    <div className="flex-1">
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

        {/* Snazzy Join Game Card */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:pb-24">
          <Card className="rounded-3xl border border-primary/10 bg-card p-8 shadow-[var(--shadow-soft)] sm:p-12">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                  <Gamepad2 className="size-4 animate-bounce" /> Live Multiplayer
                </div>
                <h2 className="font-display text-3xl font-bold tracking-tight">Join a Live Game</h2>
                <p className="text-sm text-muted-foreground max-w-md">
                  Have a 6-digit room PIN from a host? Enter it here to join the game session and start answering live.
                </p>
              </div>

              <div className="w-full md:max-w-xs p-1">
                <InlineJoinForm />
              </div>
            </div>
          </Card>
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
          {!user && (
            <p className="mt-8 text-center text-sm text-muted-foreground animate-fade-in">
              Not logged in? Your quizzes stay for this session only (up to 6 hours).{" "}
              <Link to="/auth" className="text-primary underline underline-offset-4">
                Log in to save them
              </Link>
              .
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
