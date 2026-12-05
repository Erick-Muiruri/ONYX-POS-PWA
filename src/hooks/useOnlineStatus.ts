"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { getPendingSalesCount, syncQueuedSales } from "@/lib/offline-queue";

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getPendingSalesCount();
      setPendingCount(count);
    } catch {
      // IndexedDB unavailable
    }
  }, []);

  const handleSync = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    const count = await getPendingSalesCount();
    if (count === 0) return;

    setIsSyncing(true);
    try {
      const { synced, failed } = await syncQueuedSales();
      if (synced > 0) {
        toast.success(`Synced ${synced} offline sale${synced > 1 ? "s" : ""} to cloud.`);
      }
      if (failed > 0) {
        toast.error(`${failed} offline sale${failed > 1 ? "s" : ""} failed to sync. Check stock.`);
      }
    } finally {
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [isSyncing, refreshPendingCount]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    refreshPendingCount();

    const onOnline = () => {
      setIsOnline(true);
      toast.info("Back online. Syncing queued sales...");
      handleSync();
    };

    const onOffline = () => {
      setIsOnline(false);
      toast.warning("You are offline. Sales will be queued locally.");
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const interval = setInterval(refreshPendingCount, 5000);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(interval);
    };
  }, [handleSync, refreshPendingCount]);

  return { isOnline, pendingCount, isSyncing, handleSync, refreshPendingCount };
}