"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { NotificationItem, NotificationType } from "@/types";

export type NotifyFunction = {
  (item: Omit<NotificationItem, "id" | "createdAt">): void;
  (type: NotificationType, title: string, message: string, duration?: number): void;
};

interface NotificationContextType {
  notifications: NotificationItem[];
  notify: NotifyFunction;
  dismiss: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const notify = useCallback(
    (...args: any[]) => {
      let type: NotificationType;
      let title: string;
      let message: string;
      let duration: number = 5000;

      if (typeof args[0] === "object" && args[0] !== null) {
        const item = args[0];
        type = item.type;
        title = item.title;
        message = item.message;
        if (item.duration !== undefined) duration = item.duration;
      } else {
        type = args[0];
        title = args[1];
        message = args[2];
        if (args[3] !== undefined) duration = args[3];
      }

      const id = Math.random().toString(36).substring(2, 9);
      const newItem: NotificationItem = {
        id,
        type,
        title,
        message,
        duration,
        createdAt: Date.now(),
      };

      setNotifications((prev) => [...prev, newItem]);

      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  return (
    <NotificationContext.Provider value={{ notifications, notify, dismiss }}>
      {children}
      {/* Top-Right Notification Container */}
      <aside aria-label="Notifications" className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {notifications.map((n) => (
          <NotificationCard key={n.id} item={n} onDismiss={() => dismiss(n.id)} />
        ))}
      </aside>
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotification must be used within a NotificationProvider");
  }
  return context;
}

function NotificationCard({ item, onDismiss }: { item: NotificationItem; onDismiss: () => void }) {
  const icons = {
    SUCCESS: <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />,
    WARNING: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />,
    ERROR: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />,
    INFO: <Info className="h-5 w-5 text-sky-500 shrink-0 mt-0.5" />,
  };

  const borders = {
    SUCCESS: "border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100",
    WARNING: "border-amber-500/30 bg-amber-50/90 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100",
    ERROR: "border-rose-500/30 bg-rose-50/90 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100",
    INFO: "border-sky-500/30 bg-sky-50/90 dark:bg-sky-950/40 text-sky-950 dark:text-sky-100",
  };

  return (
    <div
      role="alert"
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-lg border shadow-lg backdrop-blur-sm transition-all duration-300 animate-in slide-in-from-top-2 ${borders[item.type]}`}
    >
      {icons[item.type]}
      <div className="flex-1 text-sm">
        <h4 className="font-semibold leading-tight">{item.title}</h4>
        {item.message && <p className="mt-1 opacity-90 leading-relaxed text-xs">{item.message}</p>}
      </div>
      <button
        onClick={onDismiss}
        className="opacity-70 hover:opacity-100 transition-opacity p-0.5 rounded focus:outline-none"
        aria-label="Close notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
