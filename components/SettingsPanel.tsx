"use client";

import { useGaiiaConnection } from "@/contexts/GaiiaConnectionContext";

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const { instanceUrl, isConnected, useMockData, disconnect, setUseMockData } = useGaiiaConnection();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-[90] bg-black/40" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[95] w-80 bg-zinc-900 border-l border-zinc-800 shadow-2xl overflow-y-auto">
        <div className="p-5">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-zinc-100">Settings</h2>
            <button
              onClick={onClose}
              className="text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Connection Status */}
          <div className="rounded-lg border border-zinc-800 bg-zinc-800/30 p-4 mb-4">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-2">Connection</p>
            {isConnected ? (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-sm text-emerald-400">Connected</span>
                </div>
                <p className="text-xs text-zinc-500 font-mono mb-3 truncate">{instanceUrl}</p>
                <button
                  onClick={() => { disconnect(); onClose(); }}
                  className="w-full rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
                >
                  Disconnect
                </button>
              </>
            ) : useMockData ? (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="text-sm text-amber-400">Demo Mode</span>
                </div>
                <p className="text-xs text-zinc-500 mb-3">Using mock data</p>
                <button
                  onClick={() => { setUseMockData(false); onClose(); }}
                  className="w-full rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-colors"
                >
                  Connect to gaiia instance
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-zinc-600" />
                <span className="text-sm text-zinc-500">Not connected</span>
              </div>
            )}
          </div>

          {/* Mock Data Toggle */}
          {isConnected && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-800/30 p-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-sm text-zinc-300">Use Mock Data</p>
                  <p className="text-[10px] text-zinc-600">Override live data with demo data</p>
                </div>
                <input
                  type="checkbox"
                  checked={useMockData}
                  onChange={(e) => setUseMockData(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 text-emerald-500 focus:ring-0 accent-emerald-500"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
