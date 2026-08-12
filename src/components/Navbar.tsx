import { Link, useNavigate } from "@tanstack/react-router";
import { Moon, Sun, LayoutDashboard, LogOut, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { JoinGameDialog } from "@/components/JoinGameDialog";

export function Navbar() {
  const { theme, toggle } = useTheme();
  const { user, isAdmin, firstName } = useAuth();
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-3">
        <Link to="/" className="mr-auto font-display text-xl font-bold tracking-tight">
          Quiz<span className="text-primary">Maker</span>
        </Link>

        <Button asChild variant="ghost" size="sm">
          <Link to="/quizzes">Quizzes</Link>
        </Button>

        <JoinGameDialog />

        {user ? (
          <>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <LayoutDashboard /> {firstName}
              </Link>
            </Button>
            {isAdmin && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin">
                  <Shield /> Admin
                </Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut /> Sign out
            </Button>
          </>
        ) : (
          <Button asChild size="sm">
            <Link to="/auth">Login</Link>
          </Button>
        )}

        <Button
          variant="outline"
          size="icon"
          aria-label="Toggle light and dark mode"
          onClick={toggle}
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
      </nav>
    </header>
  );
}
