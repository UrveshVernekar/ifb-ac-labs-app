"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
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
      <header className="flex h-14 items-center justify-between px-6 border-b bg-card/60 backdrop-blur-sm">
        <div className="flex items-center gap-2.5 font-bold tracking-tight text-lg">
          <div className="relative w-20 h-6">
            <Image
              src="/images/IFB.png"
              alt="IFB Logo"
              fill
              sizes="80px"
              className="object-contain dark:brightness-0 dark:invert"
              priority
            />
          </div>
          <span className="text-foreground font-black text-sm tracking-tight">
            LABS
          </span>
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
            <CardHeader className="space-y-2 text-center pb-4">
              <div className="relative w-36 h-10 mx-auto mb-1">
                <Image
                  src="/images/IFB.png"
                  alt="IFB Logo"
                  fill
                  sizes="144px"
                  className="object-contain dark:brightness-0 dark:invert"
                  priority
                />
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
          </Card>

          {/* Footer Notice */}
          <div className="text-center text-[11px] text-muted-foreground space-y-1">
            {/* <p>
              IFB Industries Ltd. AC Division
            </p> */}
            <p className="text-[10px] opacity-75">
              Secure AES-256 JWT Authentication · MySQL 8.0 <span className="font-mono">lab_db</span>
            </p>
            <p>
              Developed with ❤️ by the IIoT Team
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
