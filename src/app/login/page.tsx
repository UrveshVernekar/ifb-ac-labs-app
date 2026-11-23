"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { validatePasswordCriteria } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/common/theme-toggle";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Building2,
  Sparkles,
  UserCheck,
} from "lucide-react";

const DEMO_PERSONAS = [
  {
    role: "SUPER_ADMIN",
    roleName: "Super Admin (You)",
    name: "Urvesh Vernekar",
    email: "urvesh_vernekar@ifbglobal.com",
    password: "Admin@123",
    badge: "Enterprise Root",
  },
  {
    role: "HOD",
    roleName: "QA HOD",
    name: "Rajesh Kamat",
    email: "qa.hod@ifb-demo.local",
    password: "Ifbgoa123$#",
    badge: "Approvals PIC",
  },
  {
    role: "INC",
    roleName: "Lab Incharge",
    name: "Mahesh Gaonkar",
    email: "dqa.incharge@ifb-demo.local",
    password: "Ifbgoa123$#",
    badge: "Chamber Custody",
  },
  {
    role: "RD",
    roleName: "R&D Design",
    name: "Sneha Fernandes",
    email: "sneha.f@ifb-demo.local",
    password: "Ifbgoa123$#",
    badge: "Requisitions",
  },
  {
    role: "TECH",
    roleName: "Lab Technician",
    name: "Rohan Parab",
    email: "rohan.p@ifb-demo.local",
    password: "Ifbgoa123$#",
    badge: "Execution",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live password criteria validation
  const validation = validatePasswordCriteria(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.success) {
        const from = searchParams.get("from") || "/";
        router.push(from);
        router.refresh();
      } else {
        setErrorMessage(result.error || "Invalid email or password");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDemo = (persona: (typeof DEMO_PERSONAS)[0]) => {
    setEmail(persona.email);
    setPassword(persona.password);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* Top Bar with Brand & Theme Toggle */}
      <header className="flex h-14 items-center justify-between px-6 border-b bg-card/60 backdrop-blur-md">
        <div className="flex items-center gap-2 font-bold tracking-tight text-lg">
          <span className="text-red-600 dark:text-red-500 font-black tracking-normal">IFB</span>
          <span className="text-foreground">LABS</span>
          <div className="h-4 w-px bg-border mx-1" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Quality Assurance Portal
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Login Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md space-y-6">
          {/* Card Header & Brand */}
          <Card className="border shadow-lg">
            <CardHeader className="space-y-1.5 text-center pb-4">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl font-bold tracking-tight">
                Sign In to Your Account
              </CardTitle>
              <CardDescription className="text-xs">
                Enter your credentials to access the Multi-Lab Management Portal
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Error Banner */}
                {errorMessage && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="flex-1">{errorMessage}</span>
                  </div>
                )}

                {/* Email Address */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Email Address (Username)</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. urvesh_vernekar@ifbglobal.com"
                      className="pl-9 h-9 text-xs"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">Password</label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="pl-9 pr-9 h-9 text-xs"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground focus:outline-none"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Criteria Checklist (Realtime Indicator) */}
                {password.length > 0 && (
                  <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5 text-[11px]">
                    <span className="font-semibold text-muted-foreground block text-[10px] uppercase tracking-wider">
                      Password Requirements:
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {validation.criteria.minLength ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={validation.criteria.minLength ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-muted-foreground"}>
                          Min 8 characters
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {validation.criteria.hasUppercase ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={validation.criteria.hasUppercase ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-muted-foreground"}>
                          1 Uppercase letter
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {validation.criteria.hasLowercase ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={validation.criteria.hasLowercase ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-muted-foreground"}>
                          1 Lowercase letter
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {validation.criteria.hasNumber ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={validation.criteria.hasNumber ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-muted-foreground"}>
                          1 Number (0-9)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 col-span-2">
                        {validation.criteria.hasSpecial ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={validation.criteria.hasSpecial ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-muted-foreground"}>
                          1 Special character (!@#$%^&*)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Remember Me */}
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <Checkbox
                      checked={rememberMe}
                      onCheckedChange={(c) => setRememberMe(Boolean(c))}
                    />
                    <span className="text-muted-foreground">Keep me signed in for 7 days</span>
                  </label>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-9 text-xs font-semibold shadow-xs"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Signing in...</span>
                    </div>
                  ) : (
                    <span>Sign In to Portal</span>
                  )}
                </Button>
              </form>
            </CardContent>

            {/* Quick Demo Credentials Autofill Accordion */}
            <CardFooter className="flex flex-col gap-3 pt-0 border-t bg-muted/15 p-4 rounded-b-xl text-xs">
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-1.5 text-muted-foreground font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>Quick Test Login (Demo Accounts):</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 w-full">
                {DEMO_PERSONAS.slice(0, 3).map((p) => (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => handleSelectDemo(p)}
                    className="flex items-center justify-between p-2 rounded-md border bg-background hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 text-primary" />
                      <div>
                        <span className="font-semibold text-foreground text-xs">{p.name}</span>
                        <span className="text-[10px] text-muted-foreground block">{p.email}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-medium">
                      {p.roleName}
                    </Badge>
                  </button>
                ))}
              </div>
            </CardFooter>
          </Card>

          {/* Footer Notice */}
          <div className="text-center text-[11px] text-muted-foreground space-y-1">
            <p>
              IFB Industries Ltd. · Refrigeration & Air Conditioning Division
            </p>
            <p className="text-[10px] opacity-75">
              Secure AES-256 JWT Authentication · MySQL 8.0 <span className="font-mono">lab_db</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
