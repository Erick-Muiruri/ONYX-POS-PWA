"use client";

import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineBanner() {
  const { isOnline, pendingCount, isSyncing, handleSync } = useOnlineStatus();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2 text-xs sm:text-sm font-medium ${
        !isOnline
          ? "bg-amber-500/20 text-amber-300 border-b border-amber-500/30"
          : "bg-primary/20 text-primary border-b border-primary/30"
      }`}
    >
      <div className="flex items-center gap-2">
        {!isOnline ? (
          <CloudOff className="h-4 w-4 shrink-0" />
        ) : (
          <Wifi className="h-4 w-4 shrink-0" />
        )}
        <span>
          {!isOnline
            ? `Offline mode — ${pendingCount} sale${pendingCount === 1 ? "" : "s"} queued locally`
            : `${pendingCount} offline sale${pendingCount === 1 ? "" : "s"} ready to sync`}
        </span>
      </div>

      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Syncing..." : "Sync Now"}
        </button>
      )}
    </div>
  );
}