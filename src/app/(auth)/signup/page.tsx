"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wind, ArrowRight, ArrowLeft } from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { SkipToMainLink } from "@/components/ui/SkipToMainLink";

export default function SignupPage() {
  const router = useRouter();
  const { updateUserPreferences, showToast } = useAerisStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      updateUserPreferences({ name: name.trim(), isDemoUser: false });
    }
    showToast("Account created! Let's personalize your city.", { tone: "success" });
    router.push("/onboarding");
  };

  return (
    <div className="relative overflow-x-clip min-h-dvh bg-background bg-sky-horizon text-foreground flex flex-col justify-between p-4 sm:p-8">
      <SkipToMainLink />
      <div
        aria-hidden="true"
        className="aurora-drift pointer-events-none fixed left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[340px] rounded-full bg-accent/10 blur-[110px]"
      />
      <header className="relative z-10 max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
            <Wind className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold tracking-tight text-sm text-foreground">AERIS</span>
        </Link>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-md mx-auto my-10 focus:outline-none"
      >
        <div className="atmosphere-card rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Start living with{" "}
              <span className="font-serif italic font-normal text-accent">clearer air.</span>
            </h1>
            <p className="text-xs sm:text-sm text-foreground-secondary">
              Free personal forecasts, outdoor timing, indoor care sizing, and clean habit tracking.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-name"
                className="text-xs font-medium text-foreground-secondary block"
              >
                Your First Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya"
                className="glass-input w-full px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="text-xs font-medium text-foreground-secondary block"
              >
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="glass-input w-full px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-password"
                className="text-xs font-medium text-foreground-secondary block"
              >
                Create Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="glass-input w-full px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted"
              />
            </div>

            <button
              type="submit"
              {...liquidPointerProps}
              className="lg-btn lg-btn-prominent w-full inline-flex items-center justify-center gap-2 min-h-[48px] rounded-full text-sm font-semibold mt-2"
            >
              <span>Personalize My Routine</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <p className="text-center text-xs text-foreground-muted pt-3 border-t border-white/[0.07]">
            Already have an account?{" "}
            <Link href="/login" className="text-foreground font-medium hover:text-accent">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <footer className="text-center text-xs text-foreground-muted">
        No ads • No trackers • Open atmospheric intelligence
      </footer>
    </div>
  );
}
