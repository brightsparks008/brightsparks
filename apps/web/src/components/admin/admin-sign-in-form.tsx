"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AdminSignInFormProps = {
  defaultEmail: string;
  onSubmit: (email: string, password: string) => Promise<void>;
};

export function AdminSignInForm({ defaultEmail, onSubmit }: AdminSignInFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function run() {
    setError(null);
    setIsPending(true);
    try {
      await onSubmit(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md border-zinc-300/60 bg-white/95 shadow-xl shadow-zinc-900/10 backdrop-blur">
      <CardHeader>
        <CardTitle className="font-mono text-2xl tracking-tight">Admin Access</CardTitle>
        <CardDescription>Sign in with an admin account to access the console.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="admin-email">Email</Label>
          <Input
            id="admin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-password">Password</Label>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="********"
          />
          <p className="text-xs text-muted-foreground">
            Use the password assigned to this admin account.
          </p>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button
          type="button"
          onClick={() => void run()}
          disabled={isPending || !email || !password}
          className="w-full"
        >
          {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          Sign In
        </Button>
      </CardContent>
    </Card>
  );
}
