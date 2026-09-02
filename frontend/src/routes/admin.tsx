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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowUpDown,
  Calendar,
  BookOpen,
  Users,
  SlidersHorizontal,
  Radiation,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Trash2,
  Edit,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fetchAdminData,
  toggleQuizDefault,
  adminEditQuiz,
  adminDeleteQuiz,
  toggleUserAdminRole,
  masterDelete,
  type AdminDataQuiz,
  type AdminDataProfile,
} from "@/lib/api";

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
  const [sortBy, setSortBy] = useState<string>("join-asc");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const { data, refetch } = useQuery({
    queryKey: ["admin-data", user?.id],
    enabled: Boolean(user) && isAdmin,
    queryFn: async () => {
      return fetchAdminData();
    },
  });

  // Sorting, filtering & dialog states
  const [quizSortBy, setQuizSortBy] = useState<string>("created-desc");
  const [analyticsTimeRange, setAnalyticsTimeRange] = useState<string>("all");

  // Manage Admins state
  const [adminEmail, setAdminEmail] = useState("");
  const [foundUser, setFoundUser] = useState<AdminDataProfile | null>(null);
  const [searched, setSearched] = useState(false);
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);

  // Edit Quiz state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<AdminDataQuiz | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [editTimer, setEditTimer] = useState(15);
  const [editIsPublic, setEditIsPublic] = useState(true);

  // Master Delete state
  const [isMasterDeleteDialogOpen, setIsMasterDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<"all" | "quizzes" | "users">("all");
  const [confirmText, setConfirmText] = useState("");

  // Action Handlers
  const handleUserSearch = () => {
    if (!adminEmail.trim()) {
      toast.error("Please enter an email address");
      return;
    }
    const matched = data?.profiles.find(
      (p) => p.email.trim().toLowerCase() === adminEmail.trim().toLowerCase()
    );
    setFoundUser(matched || null);
    setSearched(true);
  };

  const handleRoleToggle = async (makeAdmin: boolean) => {
    try {
      await toggleUserAdminRole(adminEmail, makeAdmin);
      toast.success(
        `Successfully ${makeAdmin ? "promoted to Admin" : "removed from Admin"}`
      );
      setFoundUser(null);
      setSearched(false);
      setAdminEmail("");
      setIsAdminDialogOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    }
  };

  const openEditQuiz = (quiz: AdminDataQuiz) => {
    setEditingQuiz(quiz);
    setEditTitle(quiz.title);
    setEditDescription(quiz.description || "");
    setEditTopic(quiz.topic || "");
    setEditTimer(quiz.timerSeconds);
    setEditIsPublic(quiz.is_public);
    setIsEditDialogOpen(true);
  };

  const handleEditQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuiz) return;
    try {
      await adminEditQuiz(editingQuiz.id, {
        title: editTitle,
        description: editDescription,
        topic: editTopic,
        timerSeconds: Number(editTimer),
        isPublic: editIsPublic,
        questions: editingQuiz.questionsList,
      });
      toast.success("Quiz updated successfully");
      setIsEditDialogOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update quiz");
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) return;
    try {
      await adminDeleteQuiz(quizId);
      toast.success("Quiz deleted successfully");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete quiz");
    }
  };

  const handleToggleDefault = async (quizId: string, isDefault: boolean) => {
    try {
      await toggleQuizDefault(quizId, isDefault);
      toast.success(
        `Successfully ${isDefault ? "marked as Default" : "removed from Default"}`
      );
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update default status");
    }
  };

  const handleMasterDelete = async () => {
    if (confirmText.toUpperCase() !== "CONFIRM") {
      toast.error("Please type CONFIRM to execute master delete");
      return;
    }
    try {
      const res = await masterDelete(deleteTarget);
      toast.success(res.message || "Factory reset completed successfully");
      setIsMasterDeleteDialogOpen(false);
      setConfirmText("");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to execute master delete");
    }
  };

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

  const sortedProfiles = [...(data?.profiles ?? [])].sort((a, b) => {
    switch (sortBy) {
      case "name-asc":
        return getFullName(a).localeCompare(getFullName(b));
      case "name-desc":
        return getFullName(b).localeCompare(getFullName(a));
      case "join-asc":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case "join-desc":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "quizzes-desc":
        return (quizzesByOwner.get(b.id) ?? 0) - (quizzesByOwner.get(a.id) ?? 0);
      case "quizzes-asc":
        return (quizzesByOwner.get(a.id) ?? 0) - (quizzesByOwner.get(b.id) ?? 0);
      default:
        return 0;
    }
  });

  const sortedQuizzes = [...(data?.quizzes ?? [])].sort((a, b) => {
    switch (quizSortBy) {
      case "title-asc":
        return a.title.localeCompare(b.title);
      case "title-desc":
        return b.title.localeCompare(a.title);
      case "questions-desc":
        return (b.questions?.[0]?.count ?? 0) - (a.questions?.[0]?.count ?? 0);
      case "questions-asc":
        return (a.questions?.[0]?.count ?? 0) - (b.questions?.[0]?.count ?? 0);
      case "created-desc":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "created-asc":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      default:
        return 0;
    }
  });

  const defaultQuizzes = sortedQuizzes.filter((q) => q.isDefault);
  const normalQuizzes = sortedQuizzes.filter((q) => !q.isDefault);

  const filterByTimeRange = (item: any) => {
    if (analyticsTimeRange === "all") return true;
    const itemDate = new Date(item.created_at || item.createdAt);
    const now = new Date();
    let threshold = new Date();
    
    if (analyticsTimeRange === "30days") {
      threshold.setDate(now.getDate() - 30);
    } else if (analyticsTimeRange === "7days") {
      threshold.setDate(now.getDate() - 7);
    } else if (analyticsTimeRange === "today") {
      threshold.setHours(0, 0, 0, 0);
    }
    return itemDate >= threshold;
  };

  const filteredProfiles = (data?.profiles ?? []).filter(filterByTimeRange);
  const filteredQuizzes = (data?.quizzes ?? []).filter(filterByTimeRange);
  const filteredRooms = (data?.rooms ?? []).filter(filterByTimeRange);
  const filteredVisits = (data?.visits ?? []).filter(filterByTimeRange);

  const analytics = [
    { label: "Members", value: filteredProfiles.length },
    { label: "Quizzes", value: filteredQuizzes.length },
    { label: "Rooms hosted", value: filteredRooms.length },
    {
      label: "Plays",
      value: filteredRooms.reduce((s, r) => s + (r.game_players?.[0]?.count ?? 0), 0),
    },
    { label: "Site visits", value: filteredVisits.length },
  ];

  if (!loading && user && !isAdmin) {
    return (
      <div className="flex-1">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold">Admin access required</h1>
          <p className="mt-2 text-muted-foreground">This area is only for QuizMaker admins.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome back, {firstName}!</h1>
            <p className="mt-1 font-display text-sm tracking-widest text-primary uppercase">
              Admin level Access
            </p>
          </div>
          <Button
            variant="destructive"
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 font-display font-bold uppercase tracking-wider text-xs border border-red-500/20 shadow-[0_0_15px_rgba(220,38,38,0.15)] transition-all duration-200 shrink-0 cursor-pointer"
            onClick={() => {
              setIsMasterDeleteDialogOpen(true);
              setConfirmText("");
              setDeleteTarget("all");
            }}
          >
            <Radiation className="size-4" style={{ animation: "spin 8s linear infinite" }} />
            Master Delete
          </Button>
        </div>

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
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <CardTitle className="font-display text-xl">All members</CardTitle>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                <Button
                  variant="outline"
                  className="font-semibold flex items-center justify-center gap-2 border-primary/20 hover:bg-primary/5 hover:text-primary transition-all duration-200"
                  onClick={() => {
                    setIsAdminDialogOpen(true);
                    setSearched(false);
                    setFoundUser(null);
                    setAdminEmail("");
                  }}
                >
                  <ShieldCheck className="size-4" />
                  Manage Admins
                </Button>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="size-4 text-muted-foreground hidden sm:block" />
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full sm:w-[240px]">
                      <SelectValue placeholder="Sort members" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name-asc">Name A-Z</SelectItem>
                      <SelectItem value="name-desc">Name Z-A</SelectItem>
                      <SelectItem value="join-asc">Date of Joining (Prev to Latest)</SelectItem>
                      <SelectItem value="join-desc">Date of Joining (Latest to Prev)</SelectItem>
                      <SelectItem value="quizzes-desc">Quizzes (High to Low)</SelectItem>
                      <SelectItem value="quizzes-asc">Quizzes (Low to High)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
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
                    {sortedProfiles.map((p, i) => (
                      <TableRow key={p.id}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <span>{p.first_name || "—"}</span>
                            {p.role === "admin" && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-bold text-red-500 border border-red-500/20">
                                <ShieldCheck className="size-3" /> Admin
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{p.last_name || "—"}</TableCell>
                        <TableCell>{p.email}</TableCell>
                        <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>{quizzesByOwner.get(p.id) ?? 0}</TableCell>
                        <TableCell>{invitesByHost.get(p.id) ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Modern Compact Tiles View */}
              <div className="grid grid-cols-1 gap-4 md:hidden">
                {sortedProfiles.map((p, i) => {
                  const quizzesCount = quizzesByOwner.get(p.id) ?? 0;
                  const invitesCount = invitesByHost.get(p.id) ?? 0;
                  return (
                    <div
                      key={p.id}
                      className="relative flex flex-col justify-between rounded-2xl border border-border bg-card/50 p-5 shadow-[var(--shadow-soft)] hover:border-primary/50 transition-all duration-200"
                    >
                      {/* Top profile header info */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-display font-bold text-sm tracking-wide border border-primary/20 shadow-sm">
                            {getInitials(p)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-base truncate text-foreground leading-tight flex items-center">
                              {getFullName(p)}
                              {p.role === "admin" && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-bold text-red-500 border border-red-500/20">
                                  <ShieldCheck className="size-3" /> Admin
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-muted-foreground truncate mt-0.5" title={p.email}>
                              {p.email}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 inline-flex items-center justify-center font-mono text-xs font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded-md border border-border">
                          #{i + 1}
                        </span>
                      </div>

                      {/* Divider */}
                      <div className="my-4 border-t border-border/60" />

                      {/* Info & statistics block */}
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                            Joined On
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                            <Calendar className="size-3.5 text-primary/70 shrink-0" />
                            <span>{new Date(p.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-muted/40 rounded-xl p-2 border border-border/40">
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                              Quizzes
                            </p>
                            <p className="text-sm font-bold text-foreground mt-0.5">{quizzesCount}</p>
                          </div>
                          <div className="bg-muted/40 rounded-xl p-2 border border-border/40">
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                              Invited
                            </p>
                            <p className="text-sm font-bold text-foreground mt-0.5">{invitesCount}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {tab === "quizzes" && (
          <div className="space-y-8 mt-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-tight">Quizzes Repository</h2>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <SlidersHorizontal className="size-4 text-muted-foreground hidden sm:block" />
                <Select value={quizSortBy} onValueChange={setQuizSortBy}>
                  <SelectTrigger className="w-full sm:w-[240px]">
                    <SelectValue placeholder="Sort quizzes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created-desc">Date Created (Latest)</SelectItem>
                    <SelectItem value="created-asc">Date Created (Oldest)</SelectItem>
                    <SelectItem value="title-asc">Title A-Z</SelectItem>
                    <SelectItem value="title-desc">Title Z-A</SelectItem>
                    <SelectItem value="questions-desc">Questions (High to Low)</SelectItem>
                    <SelectItem value="questions-asc">Questions (Low to High)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Default Quizzes Section */}
            <Card className="shadow-[var(--shadow-soft)] border-yellow-500/20 bg-yellow-500/[0.01]">
              <CardHeader>
                <CardTitle className="font-display text-xl flex items-center gap-2 text-yellow-600 dark:text-yellow-500">
                  <Sparkles className="size-5 fill-yellow-500/20 animate-pulse" />
                  Default System Quizzes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {defaultQuizzes.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No default system quizzes configured.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>S.no</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Topic</TableHead>
                          <TableHead>Questions</TableHead>
                          <TableHead>Visibility</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {defaultQuizzes.map((q, i) => (
                          <TableRow key={q.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">#{i + 1}</TableCell>
                            <TableCell className="font-semibold text-foreground">{q.title}</TableCell>
                            <TableCell>{q.topic ?? "—"}</TableCell>
                            <TableCell>{q.questions?.[0]?.count ?? 0} Qs</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${q.is_public ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-muted text-muted-foreground border border-border'}`}>
                                {q.is_public ? "Public" : "Private"}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {new Date(q.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs font-medium cursor-pointer"
                                  onClick={() => openEditQuiz(q)}
                                >
                                  <Edit className="size-3.5 mr-1" /> Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs font-medium border-yellow-500/30 text-yellow-600 hover:bg-yellow-500/10 cursor-pointer"
                                  onClick={() => handleToggleDefault(q.id, false)}
                                >
                                  <X className="size-3.5 mr-1" /> Remove Default
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-8 text-xs font-medium cursor-pointer"
                                  onClick={() => handleDeleteQuiz(q.id)}
                                >
                                  <Trash2 className="size-3.5 mr-1" /> Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Normal User Quizzes Section */}
            <Card className="shadow-[var(--shadow-soft)]">
              <CardHeader>
                <CardTitle className="font-display text-xl">User-Created Quizzes</CardTitle>
              </CardHeader>
              <CardContent>
                {normalQuizzes.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No user-created quizzes found in the database.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>S.no</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Topic</TableHead>
                          <TableHead>Questions</TableHead>
                          <TableHead>Visibility</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {normalQuizzes.map((q, i) => (
                          <TableRow key={q.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">#{i + 1}</TableCell>
                            <TableCell className="font-semibold text-foreground">{q.title}</TableCell>
                            <TableCell>{q.topic ?? "—"}</TableCell>
                            <TableCell>{q.questions?.[0]?.count ?? 0} Qs</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${q.is_public ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-muted text-muted-foreground border border-border'}`}>
                                {q.is_public ? "Public" : "Private"}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {new Date(q.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs font-medium cursor-pointer"
                                  onClick={() => openEditQuiz(q)}
                                >
                                  <Edit className="size-3.5 mr-1" /> Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs font-medium border-primary/20 hover:text-primary cursor-pointer"
                                  onClick={() => handleToggleDefault(q.id, true)}
                                >
                                  <Plus className="size-3.5 mr-1" /> Make Default
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-8 text-xs font-medium cursor-pointer"
                                  onClick={() => handleDeleteQuiz(q.id)}
                                >
                                  <Trash2 className="size-3.5 mr-1" /> Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {tab === "analytics" && (
          <Card className="mt-8 shadow-[var(--shadow-soft)]">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
              <CardTitle className="font-display text-xl">Platform analytics</CardTitle>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <SlidersHorizontal className="size-4 text-muted-foreground hidden sm:block" />
                <Select value={analyticsTimeRange} onValueChange={setAnalyticsTimeRange}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Time range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="30days">Last 30 Days</SelectItem>
                    <SelectItem value="7days">Last 7 Days</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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

        {/* Manage Admins Dialog */}
        <Dialog open={isAdminDialogOpen} onOpenChange={setIsAdminDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="font-display">Manage Admin Privileges</DialogTitle>
              <DialogDescription>
                Enter a user's email address to verify their existence and promote or demote them.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="search-email">Email Address</Label>
                <div className="flex gap-2">
                  <Input
                    id="search-email"
                    type="email"
                    placeholder="name@example.com"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleUserSearch()}
                  />
                  <Button onClick={handleUserSearch}>Search</Button>
                </div>
              </div>

              {searched && (
                <div className="mt-2 rounded-lg border p-4 bg-muted/30">
                  {foundUser ? (
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-muted-foreground">User Found</p>
                        <p className="font-semibold text-sm">
                          {foundUser.first_name} {foundUser.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">{foundUser.email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Current Role</p>
                        <p className="text-sm font-bold capitalize">{foundUser.role || "user"}</p>
                      </div>
                      <div className="pt-2">
                        {foundUser.role === "admin" ? (
                          <Button
                            variant="destructive"
                            className="w-full flex items-center justify-center gap-2 cursor-pointer"
                            onClick={() => handleRoleToggle(false)}
                          >
                            <UserMinus className="size-4" /> Remove Admin Status
                          </Button>
                        ) : (
                          <Button
                            variant="default"
                            className="w-full flex items-center justify-center gap-2 cursor-pointer"
                            onClick={() => handleRoleToggle(true)}
                          >
                            <UserPlus className="size-4" /> Make Admin
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-2 text-sm text-destructive">
                      User not found in our database.
                    </div>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Quiz Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle className="font-display">Edit Quiz Details</DialogTitle>
              <DialogDescription>
                Modify basic metadata of the quiz. Changes will be saved directly to MongoDB.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditQuizSubmit} className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="quiz-title">Title</Label>
                <Input
                  id="quiz-title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quiz-desc">Description</Label>
                <Input
                  id="quiz-desc"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quiz-topic">Topic</Label>
                <Input
                  id="quiz-topic"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quiz-timer">Timer (seconds per question)</Label>
                <Input
                  id="quiz-timer"
                  type="number"
                  min={5}
                  max={300}
                  value={editTimer}
                  onChange={(e) => setEditTimer(Number(e.target.value))}
                  required
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  id="quiz-public"
                  type="checkbox"
                  checked={editIsPublic}
                  onChange={(e) => setEditIsPublic(e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <Label htmlFor="quiz-public" className="cursor-pointer text-sm">
                  Make quiz public and visible to everyone
                </Label>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" className="cursor-pointer" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="cursor-pointer">Save Changes</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Master Delete Dialog */}
        <Dialog open={isMasterDeleteDialogOpen} onOpenChange={setIsMasterDeleteDialogOpen}>
          <DialogContent className="sm:max-w-[450px] border-red-500/30">
            <DialogHeader>
              <DialogTitle className="font-display text-red-600 flex items-center gap-2">
                <Radiation className="size-5 animate-spin-slow" />
                Master Delete (Factory Reset)
              </DialogTitle>
              <DialogDescription className="text-red-500 font-medium">
                CRITICAL ACTION: This utility permits wiping portions of the database. Be extremely careful.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label>Select Wipe Target</Label>
                <Select
                  value={deleteTarget}
                  onValueChange={(val: "all" | "quizzes" | "users") => setDeleteTarget(val)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Wipe target" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Everything (All Quizzes & Users)</SelectItem>
                    <SelectItem value="quizzes">Quizzes Only</SelectItem>
                    <SelectItem value="users">Users Only (Keep Admin)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-500 space-y-1">
                <p className="font-bold uppercase">Warnings:</p>
                {deleteTarget === "all" && (
                  <p>• ALL users (except you) will be deleted and booted from active sessions.</p>
                )}
                {deleteTarget === "all" && <p>• ALL quizzes (normal and default) will be deleted.</p>}
                {deleteTarget === "quizzes" && <p>• All quizzes will be permanently deleted from the site.</p>}
                {deleteTarget === "users" && <p>• Users will be wiped, but admin profiles are retained.</p>}
                <p>• This action is completely irreversible.</p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="confirm-txt" className="text-sm font-semibold">
                  Type <span className="font-mono font-bold text-red-600">CONFIRM</span> to proceed:
                </Label>
                <Input
                  id="confirm-txt"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="CONFIRM"
                  className="border-red-500/30 focus-visible:ring-red-500"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                onClick={() => setIsMasterDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="cursor-pointer"
                onClick={handleMasterDelete}
                disabled={confirmText.toUpperCase() !== "CONFIRM"}
              >
                Wipe Database
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

function getFullName(p: any) {
  const first = p.first_name || "";
  const last = p.last_name || "";
  return `${first} ${last}`.trim() || p.email.split("@")[0] || "Member";
}

function getInitials(p: any) {
  const first = p.first_name ? p.first_name[0] : "";
  const last = p.last_name ? p.last_name[0] : "";
  if (first || last) return `${first}${last}`.toUpperCase();
  return p.email ? p.email[0].toUpperCase() : "?";
}
