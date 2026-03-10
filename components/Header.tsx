"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "./ui/ThemeToggle";
import SettingsPanel from "./SettingsPanel";
import { formatTimestamp } from "@/lib/formatters";
import { useGaiiaConnection } from "@/contexts/GaiiaConnectionContext";

interface HeaderProps {
  lastRefresh: Date | null;
  onRefresh: () => void;
  refreshing: boolean;
}

export default function Header({ lastRefresh, onRefresh, refreshing }: HeaderProps) {
  const { instanceUrl, isConnected, useMockData } = useGaiiaConnection();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const displayUrl = isConnected
    ? new URL(instanceUrl!).hostname
    : useMockData
      ? "demo mode"
      : "not connected";

  return (
    <>
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <h1 className="text-lg font-semibold text-zinc-100 tracking-tight">
                gaiia <span className="text-emerald-500">Pulse</span>
              </h1>
            </div>
            <nav className="flex items-center gap-1 ml-1">
              <span className="rounded-md px-2.5 py-1 text-xs text-emerald-400 bg-emerald-500/10">
                Dashboard
              </span>
              <Link
                href="/map"
                className="rounded-md px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors"
              >
                Map
              </Link>
            </nav>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[10px] font-mono text-zinc-500">
              <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? "bg-emerald-500" : useMockData ? "bg-amber-500" : "bg-zinc-600"}`} />
              {displayUrl}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {lastRefresh && (
              <span className="hidden sm:block text-[11px] font-mono text-zinc-600">
                Updated {formatTimestamp(lastRefresh)}
              </span>
            )}
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors disabled:opacity-50"
            >
              {refreshing ? (
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 animate-spin rounded-full border border-zinc-600 border-t-emerald-500" />
                  Refreshing
                </span>
              ) : (
                "Refresh"
              )}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="rounded-md border border-zinc-700 p-1.5 text-zinc-500 hover:text-zinc-200 hover:border-zinc-600 transition-colors"
              title="Settings"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
