"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { AdminSignInForm } from "@/components/admin/admin-sign-in-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

const BOOTSTRAP_ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_BOOTSTRAP_ADMIN_EMAIL ?? "rickyblazzesystems@gmail.com";

type AdminAuthGateRenderProps = {
  adminEmail: string;
  onSignOut: () => Promise<void>;
};

type AdminAuthGateProps = {
  children: (props: AdminAuthGateRenderProps) => ReactNode;
};

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  const { signIn, signOut } = useAuthActions();
  const authState = useQuery(api.auth.isAuthenticated);
  const hasBootstrapAdminPasswordAccount = useQuery(api.admins.hasBootstrapAdminPasswordAccount);
  const isLoading = authState === undefined;
  const isAuthenticated = authState === true;
  const ensureBootstrapAdmin = useMutation(api.admins.ensureBootstrapAdmin);
  const isAdmin = useQuery(api.admins.isCurrentUserAdmin, isAuthenticated ? {} : "skip");
  const currentUserEmail = useQuery(api.admins.currentUserEmail, isAuthenticated ? {} : "skip");
  const hasAttemptedBootstrap = useRef(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || hasAttemptedBootstrap.current) {
      return;
    }

    hasAttemptedBootstrap.current = true;
    ensureBootstrapAdmin()
      .then(() => setBootstrapError(null))
      .catch((error) => {
        setBootstrapError(
          error instanceof Error ? error.message : "Could not run bootstrap admin check."
        );
      });
  }, [ensureBootstrapAdmin, isAuthenticated]);

  async function handleAuth(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const shouldBootstrapSignUp =
      hasBootstrapAdminPasswordAccount === false &&
      normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();

    await signIn("password", {
      flow: shouldBootstrapSignUp ? "signUp" : "signIn",
      email: normalizedEmail,
      password
    });
  }

  if (
    isLoading ||
    (!isAuthenticated && hasBootstrapAdminPasswordAccount === undefined) ||
    (isAuthenticated && isAdmin === undefined)
  ) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-100">
        <p className="text-sm text-zinc-600">Loading admin session...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-zinc-100 px-6 py-16">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(245,158,11,0.20),transparent_45%),radial-gradient(circle_at_80%_10%,rgba(6,182,212,0.18),transparent_40%),radial-gradient(circle_at_60%_95%,rgba(16,185,129,0.12),transparent_35%)]" />
        <section className="relative z-10 w-full">
          <AdminSignInForm defaultEmail={BOOTSTRAP_ADMIN_EMAIL} onSubmit={handleAuth} />
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-6">
        <Card className="w-full max-w-lg border-zinc-300/70">
          <CardHeader>
            <CardTitle>Not authorized</CardTitle>
            <CardDescription>
              You are signed in, but this account is not in the Convex admin list.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-zinc-600">
              Signed in as <span className="font-medium">{currentUserEmail ?? "unknown user"}</span>
            </p>
            {bootstrapError ? <p className="text-sm text-red-600">{bootstrapError}</p> : null}
            <Button variant="outline" onClick={signOut}>
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return children({
    adminEmail: currentUserEmail ?? BOOTSTRAP_ADMIN_EMAIL,
    onSignOut: signOut
  });
}
