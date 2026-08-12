import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus, Rocket, Trash2, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { saveLocalQuiz } from "@/lib/local-quizzes";

type Draft = {
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
};

const emptyQuestion = (): Draft => ({
  prompt: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A",
});

export function QuizBuilder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<Draft[]>([emptyQuestion()]);
  const [timerOpen, setTimerOpen] = useState(false);
  const [timer, setTimer] = useState("15");
  const [busy, setBusy] = useState(false);

  function update(index: number, patch: Partial<Draft>) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function validate() {
    if (!title.trim()) {
      toast.error("Please enter the quiz title");
      return false;
    }
    const bad = questions.findIndex(
      (q) =>
        !q.prompt.trim() ||
        !q.option_a.trim() ||
        !q.option_b.trim() ||
        !q.option_c.trim() ||
        !q.option_d.trim(),
    );
    if (bad !== -1) {
      toast.error(`Question ${bad + 1} is incomplete`);
      return false;
    }
    return true;
  }

  async function finish(saveToDashboard: boolean) {
    const seconds = Number(timer);
    if (!user) {
      const quiz = saveLocalQuiz({
        title: title.trim(),
        description: description.trim(),
        timer_seconds: seconds,
        questions,
      });
      setTimerOpen(false);
      toast.success("Quiz published for this session. Log in to save it permanently.");
      navigate({ to: "/quizzes", search: { guest: quiz.id } });
      return;
    }

    setBusy(true);
    const { data: quiz, error } = await supabase
      .from("quizzes")
      .insert({
        owner_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        timer_seconds: seconds,
        is_public: !saveToDashboard,
        topic: "Custom",
      })
      .select("id")
      .single();

    if (error || !quiz) {
      setBusy(false);
      toast.error(error?.message ?? "Could not publish quiz");
      return;
    }

    const { error: qError } = await supabase.from("questions").insert(
      questions.map((q, i) => ({
        quiz_id: quiz.id,
        position: i + 1,
        prompt: q.prompt.trim(),
        option_a: q.option_a.trim(),
        option_b: q.option_b.trim(),
        option_c: q.option_c.trim(),
        option_d: q.option_d.trim(),
        correct_option: q.correct_option,
      })),
    );
    setBusy(false);
    if (qError) {
      toast.error(qError.message);
      return;
    }
    setTimerOpen(false);
    toast.success(saveToDashboard ? "Quiz saved to your dashboard" : "Quiz published");
    navigate({ to: saveToDashboard ? "/dashboard" : "/quizzes" });
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-[var(--shadow-soft)]">
        <CardHeader>
          <CardTitle className="font-display text-xl">Quiz details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Quiz title</Label>
            <Input
              id="title"
              placeholder="Enter the Quiz Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              placeholder="Description (Optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {questions.map((q, i) => (
        <Card key={i} className="shadow-[var(--shadow-soft)]">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-display text-lg">Question {i + 1}</CardTitle>
            {questions.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove question ${i + 1}`}
                onClick={() => setQuestions((qs) => qs.filter((_, idx) => idx !== i))}
              >
                <Trash2 />
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Enter your Question here"
              value={q.prompt}
              onChange={(e) => update(i, { prompt: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {(["a", "b", "c", "d"] as const).map((letter) => (
                <div key={letter} className="flex items-center gap-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary font-display text-sm font-bold text-secondary-foreground uppercase">
                    {letter}
                  </span>
                  <Input
                    placeholder="Enter the option"
                    value={q[`option_${letter}` as keyof Draft] as string}
                    onChange={(e) => update(i, { [`option_${letter}`]: e.target.value } as Partial<Draft>)}
                  />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Which option is correct?</Label>
              <Select
                value={q.correct_option}
                onValueChange={(v) => update(i, { correct_option: v })}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["A", "B", "C", "D"].map((o) => (
                    <SelectItem key={o} value={o}>
                      Option {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}>
          <Plus /> Add another Question
        </Button>
        <Button
          onClick={() => {
            if (validate()) setTimerOpen(true);
          }}
        >
          <Rocket /> Publish Quiz
        </Button>
      </div>

      <Dialog open={timerOpen} onOpenChange={setTimerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              <Timer className="mr-2 inline size-5" />
              Set a timer for each question
            </DialogTitle>
            <DialogDescription>
              Players will have this much time to answer every question.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {["5", "10", "15", "30"].map((s) => (
              <Button
                key={s}
                variant={timer === s ? "default" : "outline"}
                onClick={() => setTimer(s)}
              >
                {s}s
              </Button>
            ))}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => finish(false)} disabled={busy}>
              Publish publicly
            </Button>
            {user && (
              <Button onClick={() => finish(true)} disabled={busy}>
                Save Quiz to Dashboard
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
