import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Moon, Sun, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTheme } from "@/lib/theme";
import { apiLogin, apiSignup } from "@/lib/api";
import { useAuth } from "@/lib/use-auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Log in or Sign up — QuizMaker" },
      {
        name: "description",
        content:
          "Log in to QuizMaker to save your quizzes, invite players and track your quiz stats.",
      },
      { property: "og:title", content: "Log in or Sign up — QuizMaker" },
      { property: "og:description", content: "Save quizzes, invite players and track stats." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const result = await apiLogin(form.email.trim(), form.password);
        login(result.token, result.user);
        toast.success("Welcome back!");
        navigate({ to: "/dashboard" });
        return;
      }

      if (form.password !== form.confirm) {
        toast.error("Passwords do not match");
        return;
      }
      const result = await apiSignup(
        form.firstName.trim(),
        form.lastName.trim(),
        form.email.trim(),
        form.password,
      );
      login(result.token, result.user);
      toast.success("Account created!");
      navigate({ to: "/dashboard" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl font-bold">
            Quiz<span className="text-primary">Maker</span>
          </Link>
          <Button variant="outline" size="icon" aria-label="Toggle theme" onClick={toggle}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>

        <Card className="shadow-[var(--shadow-soft)]">
          <CardHeader>
            <CardTitle className="font-display text-2xl">
              {mode === "login" ? "Log in" : "Create an account"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              {mode === "signup" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="first">First name</Label>
                    <Input
                      id="first"
                      placeholder="Enter your First Name"
                      value={form.firstName}
                      onChange={set("firstName")}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last">Last name</Label>
                    <Input
                      id="last"
                      placeholder="Enter your Last Name"
                      value={form.lastName}
                      onChange={set("lastName")}
                      required
                    />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={
                    mode === "login"
                      ? "Enter your registered Email address"
                      : "Enter your Email Address"
                  }
                  value={form.email}
                  onChange={set("email")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={set("password")}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="confirm">Confirm password</Label>
                  <div className="relative">
                    <Input
                      id="confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={form.confirm}
                      onChange={set("confirm")}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none"
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                {mode === "login" ? "Log in" : "Sign up"}
              </Button>
            </form>

            <button
              type="button"
              className="mt-4 w-full text-sm text-primary underline underline-offset-4"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Create an Account" : "Already have an Account? Log in"}
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
