import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toPng } from "html-to-image";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";

export const Route = createFileRoute("/dashboard/stats")({
  head: () => ({
    meta: [
      { title: "Your Quiz Stats — QuizMaker" },
      {
        name: "description",
        content:
          "Graphs of quizzes created, questions written, correct and incorrect answers and player rankings.",
      },
      { property: "og:title", content: "Your Quiz Stats — QuizMaker" },
      { property: "og:description", content: "Shareable graphs of your quiz performance." },
    ],
  }),
  component: StatsPage,
});

type View = "overview" | "answers" | "ranking";

function StatsPage() {
  const { user, firstName, loading } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<View>("overview");
  const shotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data } = useQuery({
    queryKey: ["my-stats", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data: quizzes } = await supabase
        .from("quizzes")
        .select("id, title, questions(count)")
        .eq("owner_id", user!.id);
      const { data: rooms } = await supabase
        .from("game_rooms")
        .select("id, pin, game_players(name, score, correct_count, incorrect_count)")
        .eq("host_id", user!.id);

      const players = (rooms ?? []).flatMap((r) => r.game_players ?? []);
      return {
        quizCount: quizzes?.length ?? 0,
        questionCount: (quizzes ?? []).reduce((sum, q) => sum + (q.questions?.[0]?.count ?? 0), 0),
        correct: players.reduce((s, p) => s + p.correct_count, 0),
        incorrect: players.reduce((s, p) => s + p.incorrect_count, 0),
        playerCount: players.length,
        ranking: [...players].sort((a, b) => b.score - a.score).slice(0, 8),
      };
    },
  });

  const chartData =
    view === "overview"
      ? [
          { label: "Quizzes", value: data?.quizCount ?? 0 },
          { label: "Questions", value: data?.questionCount ?? 0 },
          { label: "Players invited", value: data?.playerCount ?? 0 },
        ]
      : view === "answers"
        ? [
            { label: "Correct", value: data?.correct ?? 0 },
            { label: "Incorrect", value: data?.incorrect ?? 0 },
          ]
        : (data?.ranking ?? []).map((p) => ({ label: p.name, value: p.score }));

  async function screenshot() {
    if (!shotRef.current) return;
    try {
      const url = await toPng(shotRef.current, { cacheBust: true, pixelRatio: 2 });
      const link = document.createElement("a");
      link.href = url;
      link.download = `quizmaker-stats-${view}.png`;
      link.click();
      toast.success("Stats image downloaded — share it anywhere!");
    } catch {
      toast.error("Could not create the image");
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Your stats</h1>
          <div className="flex gap-2">
            <Select value={view} onValueChange={(v) => setView(v as View)}>
              <SelectTrigger className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overview">Quizzes & questions</SelectItem>
                <SelectItem value="answers">Correct vs incorrect</SelectItem>
                <SelectItem value="ranking">Player ranking</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={screenshot}>
              <Camera /> Screenshot
            </Button>
          </div>
        </div>

        <div ref={shotRef} className="mt-8 rounded-2xl bg-background p-4">
          <Card className="shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="font-display text-xl">
                {firstName}'s QuizMaker stats
              </CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {chartData.length === 0 ? (
                <p className="text-muted-foreground">No data yet — host a game to see rankings.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        color: "var(--card-foreground)",
                      }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={`var(--chart-${(i % 5) + 1})`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
