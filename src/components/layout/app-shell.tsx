"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Header } from "./header";
import { Sidebar } from "./sidebar";
import { SimulationBanner } from "@/components/rbac/simulation-banner";
import { AuthProvider, useAuth } from "@/providers/auth-context";
import { NotificationProvider } from "@/components/common/notification/notification-provider";
import { Loader2 } from "lucide-react";

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // If on /login page, don't show shell headers or sidebars
  if (pathname === "/login") {
    return <>{children}</>;
  }

  // If checking authentication
  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-background gap-3">
        <div className="flex items-center gap-2">
          <div className="relative w-24 h-7">
            <Image
              src="/images/IFB.png"
              alt="IFB Logo"
              fill
              sizes="96px"
              className="object-contain dark:brightness-0 dark:invert"
              priority
            />
          </div>
          <span className="text-foreground font-black text-sm tracking-tight">
            LABS
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Verifying authentication session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen max-h-screen w-screen max-w-full flex flex-col overflow-hidden bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* Top Persistent Super Admin Simulation Banner */}
      <Suspense fallback={null}>
        <SimulationBanner />
      </Suspense>

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Responsive Collapsible Sidebar */}
        <Suspense fallback={<aside className="w-64 border-r bg-card h-full shrink-0" />}>
          <Sidebar
            isOpen={isMobileSidebarOpen}
            onClose={() => setIsMobileSidebarOpen(false)}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />
        </Suspense>

        {/* Main Application Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <Suspense fallback={<div className="h-14 shrink-0 border-b bg-card" />}>
            <Header
              onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
              isSidebarOpen={isMobileSidebarOpen}
            />
          </Suspense>

          <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 focus:outline-none">
            <Suspense fallback={<div className="p-8 text-center text-xs text-muted-foreground">Loading module...</div>}>
              {children}
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppShellContent>{children}</AppShellContent>
      </NotificationProvider>
    </AuthProvider>
  );
}
