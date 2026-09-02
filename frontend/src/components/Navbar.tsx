import { Link, useNavigate } from "@tanstack/react-router";
import { Moon, Sun, LayoutDashboard, LogOut, Shield, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/use-auth";
import { JoinGameDialog } from "@/components/JoinGameDialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

export function Navbar() {
  const { theme, toggle } = useTheme();
  const { user, isAdmin, firstName, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="font-display text-xl font-bold tracking-tight">
          Quiz<span className="text-primary">Maker</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-2 lg:gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/quizzes">Quizzes</Link>
          </Button>

          <JoinGameDialog />

          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" /> {firstName}
                </Link>
              </Button>
              {isAdmin && (
                <Button asChild variant="ghost" size="sm">
                  <Link to="/admin">
                    <Shield className="mr-2 h-4 w-4" /> Admin
                  </Link>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="mr-2 h-4 w-4" /> Sign out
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
            className="cursor-pointer"
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Toggle light and dark mode"
            onClick={toggle}
            className="cursor-pointer h-9 w-9"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user ? (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="cursor-pointer h-9 w-9">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[350px] p-6">
                <SheetHeader className="text-left border-b pb-4">
                  <SheetTitle className="font-display text-xl font-bold">
                    Quiz<span className="text-primary">Maker</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-4 py-6">
                  <div className="flex flex-col gap-3">
                    <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase">
                      Account ({firstName})
                    </div>
                    <SheetClose asChild>
                      <Button asChild variant="ghost" className="justify-start w-full">
                        <Link to="/dashboard">
                          <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                        </Link>
                      </Button>
                    </SheetClose>
                    {isAdmin && (
                      <SheetClose asChild>
                        <Button asChild variant="ghost" className="justify-start w-full">
                          <Link to="/admin">
                            <Shield className="mr-2 h-4 w-4" /> Admin Panel
                          </Link>
                        </Button>
                      </SheetClose>
                    )}
                    <SheetClose asChild>
                      <Button variant="outline" className="justify-start w-full" onClick={signOut}>
                        <LogOut className="mr-2 h-4 w-4" /> Sign out
                      </Button>
                    </SheetClose>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Login</Link>
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}

