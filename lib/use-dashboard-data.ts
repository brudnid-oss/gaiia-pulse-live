"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  KPIData,
  RevenueDataPoint,
  InvoiceStatusData,
  AccountStatusData,
  AccountIssue,
  TicketStatusData,
  Ticket,
  OrderStatusData,
  OrderTypeData,
  Order,
  InventorySummaryData,
  ARAgingBucket,
  PlanMixData,
  ResolutionTrendPoint,
} from "./types";
import * as transformers from "./transformers";

export interface DashboardData {
  kpis: KPIData | null;
  revenue: RevenueDataPoint[] | null;
  invoiceStatus: InvoiceStatusData[] | null;
  accountStatus: AccountStatusData[] | null;
  accountIssues: AccountIssue[] | null;
  ticketStatus: TicketStatusData[] | null;
  recentTickets: Ticket[] | null;
  orderStatus: OrderStatusData[] | null;
  orderTypes: OrderTypeData[] | null;
  recentOrders: Order[] | null;
  inventory: InventorySummaryData | null;
  arAging: ARAgingBucket[] | null;
  planMix: PlanMixData[] | null;
  resolutionTrend: ResolutionTrendPoint[] | null;
}

interface CardError {
  card: string;
  message: string;
}

interface UseDashboardReturn {
  data: DashboardData;
  loading: boolean;
  refreshing: boolean;
  errors: CardError[];
  lastRefresh: Date | null;
  fetchData: (isRefresh?: boolean) => Promise<void>;
}

async function gaiiaPost(path: string, body: any) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

// ── Mock data fetcher (existing REST endpoints) ──────────────────────────────

async function fetchMockData(): Promise<DashboardData> {
  const [accountsRes, invoicesRes, paymentsRes, ticketsRes, ordersRes, inventoryRes] =
    await Promise.all([
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/invoices").then((r) => r.json()),
      fetch("/api/payments").then((r) => r.json()),
      fetch("/api/tickets").then((r) => r.json()),
      fetch("/api/orders").then((r) => r.json()),
      fetch("/api/inventory").then((r) => r.json()),
    ]);

  return {
    kpis: accountsRes.kpis,
    revenue: paymentsRes.history,
    invoiceStatus: invoicesRes.status,
    accountStatus: accountsRes.status,
    accountIssues: accountsRes.issues,
    ticketStatus: ticketsRes.status,
    recentTickets: ticketsRes.recent,
    orderStatus: ordersRes.status,
    orderTypes: ordersRes.types,
    recentOrders: ordersRes.recent,
    inventory: inventoryRes.summary,
    arAging: invoicesRes.arAging,
    planMix: accountsRes.planMix,
    resolutionTrend: ticketsRes.resolutionTrend,
  };
}

// ── Live data fetcher ────────────────────────────────────────────────────────

async function fetchLiveData(
  instanceUrl: string,
  apiKey: string,
): Promise<{ data: DashboardData; errors: CardError[] }> {
  const creds = { instanceUrl, apiKey };
  const errors: CardError[] = [];

  const result: DashboardData = {
    kpis: null, revenue: null, invoiceStatus: null, accountStatus: null,
    accountIssues: null, ticketStatus: null, recentTickets: null,
    orderStatus: null, orderTypes: null, recentOrders: null, inventory: null,
    arAging: null, planMix: null, resolutionTrend: null,
  };

  // Stagger queries to respect rate limits
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // 1. Account counts
  let accountCounts: Record<string, number> = {};
  try {
    const res = await gaiiaPost("/api/gaiia/accounts", { ...creds, action: "counts" });
    if (res.error) throw new Error(res.error);
    accountCounts = res.counts;
    result.accountStatus = transformers.buildAccountStatus(accountCounts);
  } catch (e: any) {
    errors.push({ card: "accounts", message: e.message });
  }

  await delay(200);

  // 2. Ticket counts
  let ticketCounts: Record<string, number> = {};
  try {
    const res = await gaiiaPost("/api/gaiia/tickets", { ...creds, action: "counts" });
    if (res.error) throw new Error(res.error);
    ticketCounts = res.counts;
    result.ticketStatus = transformers.buildTicketStatus(ticketCounts);
  } catch (e: any) {
    errors.push({ card: "tickets", message: e.message });
  }

  await delay(200);

  // 3. Recent tickets
  try {
    const res = await gaiiaPost("/api/gaiia/tickets", { ...creds, action: "recent" });
    if (res.error) throw new Error(res.error);
    result.recentTickets = (res.nodes || []).map(transformers.transformTicket);
  } catch (e: any) {
    errors.push({ card: "recentTickets", message: e.message });
  }

  await delay(200);

  // 4. Invoices (full list for breakdown + aging)
  let invoices: transformers.GaiiaInvoice[] = [];
  try {
    const res = await gaiiaPost("/api/gaiia/invoices", { ...creds, action: "list" });
    if (res.error) throw new Error(res.error);
    invoices = res.nodes || [];
    result.invoiceStatus = transformers.buildInvoiceStatus(invoices);
    result.arAging = transformers.buildARAgingBuckets(invoices);
  } catch (e: any) {
    errors.push({ card: "invoices", message: e.message });
  }

  await delay(200);

  // 5. Orders
  let orders: transformers.GaiiaOrder[] = [];
  try {
    const res = await gaiiaPost("/api/gaiia/orders", { ...creds, action: "list" });
    if (res.error) throw new Error(res.error);
    orders = res.nodes || [];
    // Build order status from actual data
    const statusCounts: Record<string, number> = {};
    for (const o of orders) {
      const s = o.status || "unknown";
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    }
    result.orderStatus = transformers.buildOrderStatus(statusCounts);
    result.recentOrders = orders.slice(0, 5).map(transformers.transformOrder);
  } catch (e: any) {
    errors.push({ card: "orders", message: e.message });
  }

  await delay(200);

  // 6. Closed tickets for resolution trend
  try {
    const res = await gaiiaPost("/api/gaiia/tickets", {
      ...creds,
      action: "list",
      filter: { status: "CLOSED" },
    });
    if (res.error) throw new Error(res.error);
    const closedTickets = res.nodes || [];
    result.resolutionTrend = transformers.buildResolutionTrend(closedTickets);
  } catch (e: any) {
    errors.push({ card: "resolutionTrend", message: e.message });
  }

  await delay(200);

  // 7. Products for plan mix
  try {
    const res = await gaiiaPost("/api/gaiia/subscriptions", { ...creds, action: "products" });
    if (res.error) throw new Error(res.error);
    const products = res.nodes || [];
    result.planMix = products.map((p: any) => ({ plan: p.name, count: 0 }));
  } catch (e: any) {
    errors.push({ card: "planMix", message: e.message });
  }

  await delay(200);

  // 8. Inventory summary
  try {
    const res = await gaiiaPost("/api/gaiia/inventory", { ...creds, action: "items" });
    if (res.error) throw new Error(res.error);
    const items = res.nodes || [];
    const byCategory: Record<string, number> = {};
    for (const item of items) {
      const cat = item.model?.category?.name || "Other";
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    }
    result.inventory = {
      total: res.totalCount || items.length,
      byType: Object.entries(byCategory).map(([type, count]) => ({ type, count })),
    };
  } catch (e: any) {
    errors.push({ card: "inventory", message: e.message });
  }

  // 9. Build KPIs from collected data
  const overdueInvoices = invoices.filter((i) => {
    const s = (i.status || "").toLowerCase();
    return s === "past_due" || s === "overdue";
  });
  const overdueAmount = overdueInvoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0);
  const paidInvoices = invoices.filter((i) => (i.status || "").toLowerCase() === "paid");
  const mrr = paidInvoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0);

  // Net adds: count orders this month that look like installs vs disconnects
  const thisMonth = new Date();
  thisMonth.setDate(1);
  const recentOrders = orders.filter((o) => o.createdAt && new Date(o.createdAt) >= thisMonth);
  // Heuristic: completed orders = installs, cancelled = disconnects
  const newInstalls = recentOrders.filter((o) =>
    (o.status || "").toLowerCase() === "completed"
  ).length;
  const disconnects = recentOrders.filter((o) =>
    (o.status || "").toLowerCase() === "cancelled"
  ).length;

  result.kpis = transformers.buildKPIs({
    activeCount: accountCounts.ACTIVE || 0,
    suspendedCount: accountCounts.SUSPENDED || 0,
    pendingCount: accountCounts.PENDING || 0,
    cancelledCount: accountCounts.INACTIVE || 0,
    openTickets: ticketCounts.OPEN || 0,
    inProgressTickets: ticketCounts.IN_PROGRESS || 0,
    pendingOrders: orders.filter((o) => {
      const s = (o.status || "").toLowerCase();
      return s === "pending" || s === "in_progress";
    }).length,
    overdueInvoiceCount: overdueInvoices.length,
    overdueAmount: Math.round(overdueAmount),
    mrr: Math.round(mrr),
    newInstalls,
    disconnects,
  });

  // Account issues — derived from accounts with no payment methods
  // We get the suspended count from accountCounts and overdue count from invoices
  result.accountIssues = transformers.buildAccountIssues(
    0, // noPaymentCount — would need full account list, set to 0 for now
    accountCounts.SUSPENDED || 0,
    overdueInvoices.filter((i) => {
      if (!i.dueDate) return false;
      return (Date.now() - new Date(i.dueDate).getTime()) > 60 * 86400000;
    }).length,
  );

  // Revenue history from paid invoices grouped by month
  const revenueByMonth: Record<string, number> = {};
  for (const inv of paidInvoices) {
    if (!inv.paidDate && !inv.issueDate) continue;
    const date = new Date(inv.paidDate || inv.issueDate!);
    const month = date.toLocaleString("en-US", { month: "short" });
    revenueByMonth[month] = (revenueByMonth[month] || 0) + (inv.totalAmount || 0);
  }
  result.revenue = Object.entries(revenueByMonth)
    .map(([month, revenue]) => ({ month, revenue: Math.round(revenue) }))
    .slice(-12);

  return { data: result, errors };
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useDashboardData(
  instanceUrl: string | null,
  apiKey: string | null,
  useMockData: boolean,
): UseDashboardReturn {
  const [data, setData] = useState<DashboardData>({
    kpis: null, revenue: null, invoiceStatus: null, accountStatus: null,
    accountIssues: null, ticketStatus: null, recentTickets: null,
    orderStatus: null, orderTypes: null, recentOrders: null, inventory: null,
    arAging: null, planMix: null, resolutionTrend: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<CardError[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (useMockData || !instanceUrl || !apiKey) {
          const mockData = await fetchMockData();
          setData(mockData);
          setErrors([]);
        } else {
          const { data: liveData, errors: liveErrors } = await fetchLiveData(instanceUrl, apiKey);
          setData(liveData);
          setErrors(liveErrors);
        }
        setLastRefresh(new Date());
      } catch {
        setErrors([{ card: "global", message: "Failed to fetch data" }]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [instanceUrl, apiKey, useMockData],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, refreshing, errors, lastRefresh, fetchData };
}
