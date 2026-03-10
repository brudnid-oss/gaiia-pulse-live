"use client";

import { useState } from "react";
import { useGaiiaConnection } from "@/contexts/GaiiaConnectionContext";

export default function ConnectionModal() {
  const { connect, isConnecting, error, setUseMockData } = useGaiiaConnection();
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !key.trim()) return;
    await connect(url.trim(), key.trim());
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/95 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <svg className="h-8 w-8 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">
            gaiia <span className="text-emerald-500">Pulse</span>
          </h1>
        </div>

        {/* Card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl">
          <h2 className="text-lg font-semibold text-zinc-100 mb-1">Connect to gaiia</h2>
          <p className="text-sm text-zinc-500 mb-6">
            Enter your gaiia instance URL and API key to load live data.
          </p>

          <form onSubmit={handleConnect} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Instance URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://demo.gaiia.com"
                required
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-colors"
              />
              <p className="text-[10px] text-zinc-600 mt-1">The app appends /api/v1 automatically</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">API Key</label>
              <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="gaiia_sk_live_..."
                required
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-colors font-mono"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isConnecting || !url.trim() || !key.trim()}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isConnecting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Connecting...
                </span>
              ) : (
                "Connect"
              )}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-zinc-800">
            <button
              onClick={() => setUseMockData(true)}
              className="w-full rounded-lg border border-zinc-700 px-4 py-2 text-xs text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 transition-colors"
            >
              Use demo data instead
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
