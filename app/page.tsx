"use client";

import { useEffect } from "react";
import { useGaiiaConnection } from "@/contexts/GaiiaConnectionContext";
import { useDashboardData } from "@/lib/use-dashboard-data";
import ConnectionModal from "@/components/ConnectionModal";
import Header from "@/components/Header";
import KPIStrip from "@/components/dashboard/KPIStrip";
import RevenueChart from "@/components/dashboard/RevenueChart";
import InvoiceBreakdown from "@/components/dashboard/InvoiceBreakdown";
import AccountHealth from "@/components/dashboard/AccountHealth";
import TicketOverview from "@/components/dashboard/TicketOverview";
import OrderPipeline from "@/components/dashboard/OrderPipeline";
import InventorySummary from "@/components/dashboard/InventorySummary";
import ARAgingChart from "@/components/dashboard/ARAgingChart";
import PlanMixChart from "@/components/dashboard/PlanMixChart";

const REFRESH_INTERVAL = parseInt(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS || "300000", 10);

export default function Dashboard() {
  const { instanceUrl, apiKey, isConnected, useMockData } = useGaiiaConnection();
  const { data, loading, refreshing, errors, lastRefresh, fetchData } = useDashboardData(
    instanceUrl,
    apiKey,
    useMockData,
  );

  // Auto-refresh interval
  useEffect(() => {
    if (!isConnected && !useMockData) return;
    const interval = setInterval(() => fetchData(true), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData, isConnected, useMockData]);

  // Show connection modal if not connected and not using mock data
  if (!isConnected && !useMockData) {
    return <ConnectionModal />;
  }

  const globalError = errors.find((e) => e.card === "global");

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Header
        lastRefresh={lastRefresh}
        onRefresh={() => fetchData(true)}
        refreshing={refreshing}
      />

      {globalError && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-3">
          <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400 flex items-center justify-between">
            <span>{globalError.message}</span>
            <button
              onClick={() => fetchData(true)}
              className="text-xs text-red-300 hover:text-red-200 underline ml-4"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {errors.length > 0 && !globalError && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-3">
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-400">
            {errors.length} section{errors.length > 1 ? "s" : ""} couldn&apos;t load data.
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-5 space-y-5">
        <KPIStrip data={data.kpis} loading={loading} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RevenueChart data={data.revenue} loading={loading} />
          <InvoiceBreakdown data={data.invoiceStatus} loading={loading} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ARAgingChart data={data.arAging} loading={loading} />
          <PlanMixChart data={data.planMix} loading={loading} />
        </div>

        <AccountHealth
          statusData={data.accountStatus}
          issuesData={data.accountIssues}
          loading={loading}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TicketOverview
            statusData={data.ticketStatus}
            recentTickets={data.recentTickets}
            resolutionTrend={data.resolutionTrend}
            loading={loading}
          />
          <OrderPipeline
            statusData={data.orderStatus}
            typeData={data.orderTypes}
            recentOrders={data.recentOrders}
            loading={loading}
          />
        </div>

        <InventorySummary data={data.inventory} loading={loading} />

        <footer className="border-t border-zinc-800/50 pt-4 pb-8">
          <p className="text-center text-[10px] text-zinc-700 font-mono">
            gaiia Pulse — {isConnected ? `Connected to ${instanceUrl}` : "Demo Mode"} — Powered by the gaiia API
          </p>
        </footer>
      </main>
    </div>
  );
}
