import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, PlusCircle, UserPlus, Copy, Users, Check, X } from "lucide-react";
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
import {
  fetchMyQuizzes,
  deleteQuiz,
  createRoom,
  fetchMyRooms,
  approvePlayer,
  rejectPlayer,
  deactivateRoom,
  kickPlayer,
  reactivateRoom,
  deleteRoom,
} from "@/lib/api";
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

function DashboardPage() {
  const { user, firstName, loading } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"count" | "pin" | "share">("count");
  const [count, setCount] = useState("4");
  const [pin, setPin] = useState("");
  const [quizId, setQuizId] = useState("");
  const [busy, setBusy] = useState(false);
  const [playerToKick, setPlayerToKick] = useState<{ pin: string; name: string } | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data: quizzes = [], refetch: refetchQuizzes } = useQuery({
    queryKey: ["my-quizzes", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      try {
        const data = await fetchMyQuizzes();
        return (data ?? []).map((q: any) => ({
          id: q._id,
          title: q.title,
          description: q.description,
          timer_seconds: q.timerSeconds,
          is_public: q.isPublic,
          questions: [{ count: q.questions?.length ?? 0 }]
        }));
      } catch (err) {
        console.error("Error fetching my quizzes:", err);
        return [];
      }
    },
  });

  const { data: rooms = [], refetch: refetchRooms } = useQuery({
    queryKey: ["my-rooms", user?.id],
    enabled: Boolean(user),
    refetchInterval: 3000,
    queryFn: async () => {
      try {
        const data = await fetchMyRooms();
        return (data ?? []).map((r: any) => ({
          id: r._id,
          pin: r.pin,
          max_players: r.maxPlayers,
          is_active: r.isActive,
          quizzes: { title: r.quizId?.title || "Untitled Quiz" },
          game_players: [{ count: r.players?.length ?? 0 }],
          pending_players: r.pendingPlayers || [],
          players: r.players || [],
        }));
      } catch (err) {
        console.error("Error fetching my rooms:", err);
        return [];
      }
    },
  });

  async function handleCreateRoom(desiredPin: string) {
    if (!user) return;
    if (!quizId) {
      toast.error("Pick which quiz this room will play");
      return;
    }
    setBusy(true);
    try {
      const room = await createRoom(quizId, desiredPin, Number(count) || 4);
      setPin(room.pin);
      setStep("share");
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not create room");
    } finally {
      setBusy(false);
    }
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

  async function handleApprove(pin: string, name: string) {
    try {
      await approvePlayer(pin, name);
      toast.success(`${name} approved to join!`);
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not approve player");
    }
  }

  async function handleReject(pin: string, name: string) {
    try {
      await rejectPlayer(pin, name);
      toast.success(`${name} request rejected.`);
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not reject player");
    }
  }

  async function handleDeactivate(pin: string) {
    try {
      await deactivateRoom(pin);
      toast.success("Room session ended.");
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not deactivate room");
    }
  }

  async function handleKick(pin: string, name: string) {
    try {
      await kickPlayer(pin, name);
      toast.success(`${name} was kicked from the room.`);
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not kick player");
    }
  }

  async function handleReactivate(pin: string) {
    try {
      await reactivateRoom(pin);
      toast.success("Room session reactivated successfully!");
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not reactivate room");
    }
  }

  async function handleDeleteRoom(pin: string) {
    try {
      await deleteRoom(pin);
      toast.success("Room deleted successfully.");
      refetchRooms();
    } catch (err: any) {
      toast.error(err.message ?? "Could not delete room");
    }
  }

  const activeRooms = rooms.filter((r) => r.is_active);
  const inactiveRooms = rooms.filter((r) => !r.is_active);

  return (
    <div className="flex-1">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome back, {firstName}</h1>
        <p className="mt-2 text-muted-foreground">
          Build a quiz, invite players to a room, or check how your games are going.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            to="/quizzes/new"
            className="group flex flex-col justify-between aspect-auto sm:aspect-square min-h-[140px] sm:min-h-0 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
          >
            <div>
              <PlusCircle className="size-8 text-primary" />
              <p className="mt-4 font-display text-xl font-bold">Create Quiz</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">Add questions, options and a timer.</p>
          </Link>
          <button
            onClick={() => {
              setStep("count");
              setPin("");
              setOpen(true);
            }}
            className="flex flex-col justify-between aspect-auto sm:aspect-square min-h-[140px] sm:min-h-0 rounded-2xl border border-border bg-card p-6 text-left shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1 cursor-pointer"
          >
            <div>
              <UserPlus className="size-8 text-primary" />
              <p className="mt-4 font-display text-xl font-bold">Add Players</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a room PIN and invite friends.
            </p>
          </button>
          <Link
            to="/dashboard/stats"
            className="group flex flex-col justify-between aspect-auto sm:aspect-square min-h-[140px] sm:min-h-0 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-transform hover:-translate-y-1"
          >
            <div>
              <BarChart3 className="size-8 text-primary" />
              <p className="mt-4 font-display text-xl font-bold">See Stats</p>
            </div>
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
                          try {
                            await deleteQuiz(quiz.id);
                            refetchQuizzes();
                            toast.success("Quiz deleted");
                          } catch (err: any) {
                            toast.error(err.message ?? "Could not delete quiz");
                          }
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
          <section className="mt-12 space-y-8">
            {activeRooms.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                  <span className="relative flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                  </span>
                  Active Rooms
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {activeRooms.map((room) => (
                    <Card
                      key={room.id}
                      className="shadow-[var(--shadow-soft)] border-emerald-500/30 bg-emerald-50/20 dark:border-emerald-500/20 dark:bg-emerald-950/5 relative overflow-hidden"
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="font-display text-lg flex items-center justify-between">
                          <span>PIN {room.pin}</span>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Active
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 text-sm text-muted-foreground">
                        <div>
                          <p className="font-semibold text-foreground">{room.quizzes?.title}</p>
                          <p className="flex items-center gap-2 mt-1 text-xs">
                            <Users className="size-3.5" /> {room.game_players?.[0]?.count ?? 0} /{" "}
                            {room.max_players} players
                          </p>
                        </div>

                        {room.players && room.players.length > 0 && (
                          <div className="space-y-1.5 rounded-xl border border-border bg-card p-3">
                            <p className="text-xs font-bold text-foreground">
                              Joined Players (click to kick):
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {room.players.map((p: any) => (
                                <button
                                  key={p.name}
                                  onClick={() => setPlayerToKick({ pin: room.pin, name: p.name })}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-800 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer transition-colors border border-border"
                                  title="Click to kick player"
                                >
                                  <span>{p.name}</span>
                                  <X className="size-3 text-muted-foreground animate-pulse" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {room.pending_players && room.pending_players.length > 0 && (
                          <div className="rounded-xl border border-yellow-200 bg-yellow-50/60 p-3 space-y-2.5 dark:border-yellow-900/30 dark:bg-yellow-950/10 animate-fade-in-down">
                            <p className="text-xs font-bold text-yellow-800 dark:text-yellow-400">
                              Permission requests:
                            </p>
                            <div className="space-y-2">
                              {room.pending_players.map((p) => (
                                <div key={p.name} className="flex items-center justify-between gap-2 text-xs">
                                  <span className="text-foreground font-medium truncate max-w-[140px] sm:max-w-none">
                                    {p.name} is requesting permission to enter the room
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      onClick={() => handleApprove(room.pin, p.name)}
                                      className="h-6 w-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                                      title="Approve player"
                                    >
                                      <Check className="size-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleReject(room.pin, p.name)}
                                      className="h-6 w-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                                      title="Reject player"
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2 pt-2 border-t border-border">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => {
                              setPin(room.pin);
                              shareInvite();
                            }}
                          >
                            <Copy /> Copy invite
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="shrink-0"
                            onClick={() => handleDeactivate(room.pin)}
                            title="End Session"
                          >
                            End Session
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {inactiveRooms.length > 0 && (
              <div>
                <h2 className="font-display text-xl font-bold text-muted-foreground">Inactive Rooms</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-70">
                  {inactiveRooms.map((room) => (
                    <Card key={room.id} className="shadow-[var(--shadow-soft)] border-border bg-card">
                      <CardHeader className="pb-2">
                        <CardTitle className="font-display text-lg text-muted-foreground">
                          PIN {room.pin}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-sm text-muted-foreground">
                        <div>
                          <p className="font-medium text-foreground">{room.quizzes?.title}</p>
                          <p className="flex items-center gap-2 text-xs mt-1">
                            <Users className="size-3.5" /> {room.game_players?.[0]?.count ?? 0} players
                          </p>
                        </div>
                        <div className="flex gap-2 pt-2 border-t border-border">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => handleReactivate(room.pin)}
                          >
                            Reactivate
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 shrink-0 font-medium"
                            onClick={() => handleDeleteRoom(room.pin)}
                          >
                            Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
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
                onClick={() => handleCreateRoom(pin)}
              >
                Use this PIN
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => handleCreateRoom("")}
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

      <Dialog open={playerToKick !== null} onOpenChange={(o) => { if (!o) setPlayerToKick(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-destructive flex items-center gap-2">
              Kick player?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to kick <strong>{playerToKick?.name}</strong> out of room <strong>{playerToKick?.pin}</strong>?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setPlayerToKick(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (playerToKick) {
                  handleKick(playerToKick.pin, playerToKick.name);
                  setPlayerToKick(null);
                }
              }}
            >
              Kick Player
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
