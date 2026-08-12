import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Gamepad2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export function JoinGameDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"pin" | "name">("pin");
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function checkPin() {
    if (!/^\d{6}$/.test(pin)) {
      toast.error("Enter a valid 6 digit PIN");
      return;
    }
    setBusy(true);
    const { data } = await supabase
      .from("game_rooms")
      .select("id")
      .eq("pin", pin)
      .eq("is_active", true)
      .maybeSingle();
    setBusy(false);
    if (!data) {
      toast.error("No active game found with that PIN");
      return;
    }
    setStep("name");
  }

  function enterGame() {
    if (name.trim().length < 2) {
      toast.error("Please enter your name");
      return;
    }
    setOpen(false);
    setStep("pin");
    navigate({ to: "/play/$pin", params: { pin }, search: { name: name.trim() } });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setStep("pin");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Gamepad2 /> Join Game
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display">
            {step === "pin" ? "Join a game" : "Who's playing?"}
          </DialogTitle>
          <DialogDescription>
            {step === "pin"
              ? "Enter the 6 digit Room PIN shared with you."
              : "Enter your name to jump into the game."}
          </DialogDescription>
        </DialogHeader>

        {step === "pin" ? (
          <div className="space-y-3">
            <Label htmlFor="join-pin">6 Digit PIN</Label>
            <Input
              id="join-pin"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className="text-center font-display text-2xl tracking-[0.4em]"
            />
            <Button className="w-full" onClick={checkPin} disabled={busy}>
              {busy ? "Checking…" : "Join Room"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Label htmlFor="join-name">Your name</Label>
            <Input
              id="join-name"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button className="w-full" onClick={enterGame}>
              Let's play
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
