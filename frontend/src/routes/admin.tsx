import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — QuizMaker" },
      {
        name: "description",
        content: "Admin level access to QuizMaker members, quizzes and platform analytics.",
      },
      { property: "og:title", content: "Admin Dashboard — QuizMaker" },
      { property: "og:description", content: "Members, quizzes and analytics in one place." },
    ],
  }),
  component: AdminPage,
});

type Tab = "members" | "quizzes" | "analytics";

function AdminPage() {
  const { user, isAdmin, firstName, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("members");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data } = useQuery({
    queryKey: ["admin-data", user?.id],
    enabled: Boolean(user) && isAdmin,
    queryFn: async () => {
      const [{ data: profiles }, { data: quizzes }, { data: rooms }, { data: visits }] =
        await Promise.all([
          supabase.from("profiles").select("*").order("created_at", { ascending: true }),
          supabase
            .from("quizzes")
            .select("id, title, topic, owner_id, is_public, created_at, questions(count)")
            .order("created_at", { ascending: false }),
          supabase.from("game_rooms").select("id, host_id, created_at, game_players(count)"),
          supabase.from("site_visits").select("created_at"),
        ]);

      return {
        profiles: profiles ?? [],
        quizzes: quizzes ?? [],
        rooms: rooms ?? [],
        visits: visits ?? [],
      };
    },
  });

  const quizzesByOwner = new Map<string, number>();
  data?.quizzes.forEach((q) => {
    if (q.owner_id) quizzesByOwner.set(q.owner_id, (quizzesByOwner.get(q.owner_id) ?? 0) + 1);
  });
  const invitesByHost = new Map<string, number>();
  data?.rooms.forEach((r) => {
    if (r.host_id)
      invitesByHost.set(
        r.host_id,
        (invitesByHost.get(r.host_id) ?? 0) + (r.game_players?.[0]?.count ?? 0),
      );
  });

  const analytics = [
    { label: "Members", value: data?.profiles.length ?? 0 },
    { label: "Quizzes", value: data?.quizzes.length ?? 0 },
    { label: "Rooms hosted", value: data?.rooms.length ?? 0 },
    {
      label: "Plays",
      value: (data?.rooms ?? []).reduce((s, r) => s + (r.game_players?.[0]?.count ?? 0), 0),
    },
    { label: "Site visits", value: data?.visits.length ?? 0 },
  ];

  if (!loading && user && !isAdmin) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold">Admin access required</h1>
          <p className="mt-2 text-muted-foreground">This area is only for QuizMaker admins.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome back, {firstName}!</h1>
        <p className="mt-1 font-display text-sm tracking-widest text-primary uppercase">
          Admin level Access
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant={tab === "members" ? "default" : "outline"} onClick={() => setTab("members")}>
            See all Members
          </Button>
          <Button variant={tab === "quizzes" ? "default" : "outline"} onClick={() => setTab("quizzes")}>
            See all Quizzes
          </Button>
          <Button
            variant={tab === "analytics" ? "default" : "outline"}
            onClick={() => setTab("analytics")}
          >
            Analytics
          </Button>
        </div>

        {tab === "members" && (
          <Card className="mt-8 shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="font-display text-xl">All members</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.no</TableHead>
                    <TableHead>First Name</TableHead>
                    <TableHead>Last Name</TableHead>
                    <TableHead>Email Address</TableHead>
                    <TableHead>Date of Joining</TableHead>
                    <TableHead>Quizzes</TableHead>
                    <TableHead>Invited</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.profiles ?? []).map((p, i) => (
                    <TableRow key={p.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{p.first_name || "—"}</TableCell>
                      <TableCell>{p.last_name || "—"}</TableCell>
                      <TableCell>{p.email}</TableCell>
                      <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>{quizzesByOwner.get(p.id) ?? 0}</TableCell>
                      <TableCell>{invitesByHost.get(p.id) ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {tab === "quizzes" && (
          <Card className="mt-8 shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="font-display text-xl">All quizzes</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.no</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Visibility</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.quizzes ?? []).map((q, i) => (
                    <TableRow key={q.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{q.title}</TableCell>
                      <TableCell>{q.topic ?? "—"}</TableCell>
                      <TableCell>{q.questions?.[0]?.count ?? 0}</TableCell>
                      <TableCell>{q.is_public ? "Public" : "Private"}</TableCell>
                      <TableCell>{new Date(q.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {tab === "analytics" && (
          <Card className="mt-8 shadow-[var(--shadow-soft)]">
            <CardHeader>
              <CardTitle className="font-display text-xl">Platform analytics</CardTitle>
            </CardHeader>
            <CardContent className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics}>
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
                    {analytics.map((_, i) => (
                      <Cell key={i} fill={`var(--chart-${(i % 5) + 1})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
