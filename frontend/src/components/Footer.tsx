import { Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-border/70 bg-background/80 backdrop-blur py-6 mt-auto">
      <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold tracking-tight text-foreground">
            Quiz<span className="text-primary">Maker</span>
          </span>
          <span>© {new Date().getFullYear()}</span>
        </div>

        <div className="flex items-center gap-1.5 font-medium">
          <span>Developed by</span>
          <a
            href="https://www.linkedin.com/in/allencharles01/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:text-primary/80 font-semibold underline underline-offset-4 decoration-primary/40 hover:decoration-primary transition-colors"
          >
            <Linkedin className="size-4" />
            Allen Charles
          </a>
        </div>
      </div>
    </footer>
  );
}
