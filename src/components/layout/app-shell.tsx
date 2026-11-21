"use client";

import React, { useState, Suspense } from "react";
import { Header } from "./header";
import { Sidebar } from "./sidebar";
import { SimulationBanner } from "@/components/rbac/simulation-banner";
import { AuthProvider } from "@/providers/auth-context";
import { NotificationProvider } from "@/components/common/notification/notification-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <AuthProvider>
      <NotificationProvider>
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
      </NotificationProvider>
    </AuthProvider>
  );
}
