// Transforms gaiia GraphQL responses into dashboard component shapes

import type {
  KPIData,
  InvoiceStatusData,
  AccountStatusData,
  TicketStatusData,
  OrderStatusData,
  AccountIssue,
  ARAgingBucket,
  PlanMixData,
  ResolutionTrendPoint,
  Ticket,
  Order,
  Account,
  Invoice,
} from "./types";
import type { MapSubscriber, NetworkSite, TicketLocation } from "./mock-geodata";

// ── Status Mapping ───────────────────────────────────────────────────────────

// Map gaiia API status types to dashboard status strings
const ACCOUNT_STATUS_MAP: Record<string, Account["status"]> = {
  ACTIVE: "active",
  INACTIVE: "cancelled",
  LEAD: "pending",
  PENDING: "pending",
  SUSPENDED: "suspended",
};

const TICKET_STATUS_MAP: Record<string, Ticket["status"]> = {
  OPEN: "open",
  IN_PROGRESS: "in_progress",
  CLOSED: "closed",
};

const TICKET_PRIORITY_MAP: Record<string, Ticket["priority"]> = {
  LOW: "low",
  NORMAL: "medium",
  HIGH: "high",
  CRITICAL: "critical",
};

// ── Account Transformers ─────────────────────────────────────────────────────

export interface GaiiaAccount {
  id: string;
  name: string;
  readableId?: string;
  status?: { id: string; name: string; type: string };
  type?: { id: string; name: string };
  activationDate?: string;
  primaryContact?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    mobilePhone?: string;
  };
  physicalAddress?: {
    line1?: string;
    line2?: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  };
  tags?: { key: string; value: string }[];
  paymentMethods?: { nodes: { id: string; type: string }[] };
}

export function transformAccount(raw: GaiiaAccount): Account {
  const statusType = raw.status?.type || "ACTIVE";
  const addr = raw.physicalAddress;
  const contact = raw.primaryContact;
  const hasPayment = (raw.paymentMethods?.nodes?.length || 0) > 0;

  return {
    id: raw.id,
    name: raw.name,
    email: contact?.email || "",
    status: ACCOUNT_STATUS_MAP[statusType] || "active",
    created_at: raw.activationDate || new Date().toISOString(),
    cancelled_at: statusType === "INACTIVE" ? raw.activationDate : undefined,
    balance: 0,
    payment_method_on_file: hasPayment,
    phone: contact?.mobilePhone,
    address: addr?.line1,
    city: addr?.locality,
    state: addr?.region,
    zip: addr?.postalCode,
    plan: undefined, // derived from subscriptions
    plan_price: undefined,
    payment_method_type: raw.paymentMethods?.nodes?.[0]?.type,
    labels: raw.tags?.map((t) => t.value) || [],
  };
}

export function transformAccountToMapSubscriber(raw: GaiiaAccount): MapSubscriber | null {
  const addr = raw.physicalAddress;
  if (!addr?.latitude || !addr?.longitude) return null;

  const statusType = raw.status?.type || "ACTIVE";
  const contact = raw.primaryContact;
  const hasPayment = (raw.paymentMethods?.nodes?.length || 0) > 0;

  return {
    id: raw.id,
    name: raw.name,
    lat: addr.latitude,
    lng: addr.longitude,
    address: [addr.line1, addr.locality, addr.region, addr.postalCode].filter(Boolean).join(", "),
    status: ACCOUNT_STATUS_MAP[statusType] || "active",
    accountType: raw.type?.name === "Commercial" ? "Commercial" : "Residential",
    planName: "", // populated separately from subscriptions
    labels: raw.tags?.map((t) => t.value) || [],
    hasPaymentMethod: hasPayment,
    overdueBalance: 0, // populated separately from invoices
  };
}

// ── Account Status Distribution ──────────────────────────────────────────────

export function buildAccountStatus(counts: Record<string, number>): AccountStatusData[] {
  return [
    { status: "Active", count: counts.ACTIVE || 0 },
    { status: "Suspended", count: counts.SUSPENDED || 0 },
    { status: "Pending", count: counts.PENDING || 0 },
    { status: "Cancelled", count: counts.INACTIVE || 0 },
  ];
}

export function buildAccountIssues(
  noPaymentCount: number,
  suspendedCount: number,
  overdueCount: number,
): AccountIssue[] {
  return [
    { label: "No payment method on file", count: noPaymentCount, severity: "warning" },
    { label: "Suspended accounts", count: suspendedCount, severity: "critical" },
    { label: "Overdue balance > 60 days", count: overdueCount, severity: "critical" },
  ];
}

// ── Invoice Transformers ─────────────────────────────────────────────────────

export interface GaiiaInvoice {
  id: string;
  invoiceNumber?: string;
  status?: string;
  totalAmount?: number;
  dueDate?: string;
  issueDate?: string;
  paidDate?: string;
  account?: { id: string; name: string };
}

export function transformInvoice(raw: GaiiaInvoice): Invoice {
  const statusLower = (raw.status || "unpaid").toLowerCase();
  const mappedStatus = statusLower === "past_due" || statusLower === "overdue"
    ? "overdue"
    : (statusLower as Invoice["status"]);

  return {
    id: raw.id,
    account_id: raw.account?.id || "",
    account_name: raw.account?.name || "",
    amount: raw.totalAmount || 0,
    status: mappedStatus || "unpaid",
    due_date: raw.dueDate || "",
    paid_at: raw.paidDate || undefined,
    created_at: raw.issueDate || "",
  };
}

export function buildInvoiceStatus(invoices: GaiiaInvoice[]): InvoiceStatusData[] {
  const buckets: Record<string, { count: number; amount: number }> = {
    Paid: { count: 0, amount: 0 },
    Unpaid: { count: 0, amount: 0 },
    Overdue: { count: 0, amount: 0 },
    Void: { count: 0, amount: 0 },
  };

  for (const inv of invoices) {
    const status = (inv.status || "").toLowerCase();
    const amount = inv.totalAmount || 0;
    if (status === "paid") { buckets.Paid.count++; buckets.Paid.amount += amount; }
    else if (status === "past_due" || status === "overdue") { buckets.Overdue.count++; buckets.Overdue.amount += amount; }
    else if (status === "void" || status === "voided") { buckets.Void.count++; buckets.Void.amount += amount; }
    else { buckets.Unpaid.count++; buckets.Unpaid.amount += amount; }
  }

  return Object.entries(buckets).map(([status, data]) => ({
    status,
    count: data.count,
    amount: Math.round(data.amount * 100) / 100,
  }));
}

export function buildARAgingBuckets(invoices: GaiiaInvoice[]): ARAgingBucket[] {
  const now = Date.now();
  const overdue = invoices.filter((i) => {
    const s = (i.status || "").toLowerCase();
    return s === "past_due" || s === "overdue" || s === "unpaid";
  });

  const buckets: Record<string, { count: number; amount: number }> = {
    Current: { count: 0, amount: 0 },
    "1-30": { count: 0, amount: 0 },
    "31-60": { count: 0, amount: 0 },
    "61-90": { count: 0, amount: 0 },
    "90+": { count: 0, amount: 0 },
  };

  for (const inv of overdue) {
    if (!inv.dueDate) continue;
    const daysOverdue = Math.floor((now - new Date(inv.dueDate).getTime()) / 86400000);
    const amount = inv.totalAmount || 0;
    let bucket: string;
    if (daysOverdue <= 0) bucket = "Current";
    else if (daysOverdue <= 30) bucket = "1-30";
    else if (daysOverdue <= 60) bucket = "31-60";
    else if (daysOverdue <= 90) bucket = "61-90";
    else bucket = "90+";
    buckets[bucket].count++;
    buckets[bucket].amount += amount;
  }

  return Object.entries(buckets).map(([bucket, data]) => ({
    bucket,
    count: data.count,
    amount: Math.round(data.amount),
  }));
}

// ── Ticket Transformers ──────────────────────────────────────────────────────

export interface GaiiaTicket {
  id: string;
  ticketNumber?: string;
  subject?: string;
  status?: string;
  priority?: string;
  createdAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  account?: {
    id: string;
    name: string;
    physicalAddress?: { latitude?: number; longitude?: number };
  };
  category?: { id: string; name: string };
  assignees?: { nodes: { id: string; name: string }[] };
}

export function transformTicket(raw: GaiiaTicket): Ticket {
  return {
    id: raw.id,
    account_id: raw.account?.id || "",
    account_name: raw.account?.name || "",
    subject: raw.subject || "Untitled",
    status: TICKET_STATUS_MAP[(raw.status || "").toUpperCase()] || "open",
    priority: TICKET_PRIORITY_MAP[(raw.priority || "").toUpperCase()] || "medium",
    created_at: raw.createdAt || "",
    resolved_at: raw.closedAt || raw.resolvedAt || undefined,
    category: raw.category?.name,
    assigned_to: raw.assignees?.nodes?.[0]?.name,
  };
}

export function buildTicketStatus(counts: Record<string, number>): TicketStatusData[] {
  return [
    { status: "Open", count: counts.OPEN || 0 },
    { status: "In Progress", count: counts.IN_PROGRESS || 0 },
    { status: "Closed", count: counts.CLOSED || 0 },
  ];
}

export function buildResolutionTrend(tickets: GaiiaTicket[]): ResolutionTrendPoint[] {
  const closedWithDates = tickets.filter((t) => t.closedAt && t.createdAt);
  const byMonth: Record<string, { totalHours: number; count: number }> = {};

  for (const t of closedWithDates) {
    const closed = new Date(t.closedAt!);
    const created = new Date(t.createdAt!);
    const hours = (closed.getTime() - created.getTime()) / 3600000;
    if (hours < 0 || hours > 720) continue; // skip outliers > 30 days
    const month = closed.toLocaleString("en-US", { month: "short" });
    if (!byMonth[month]) byMonth[month] = { totalHours: 0, count: 0 };
    byMonth[month].totalHours += hours;
    byMonth[month].count++;
  }

  return Object.entries(byMonth)
    .map(([month, data]) => ({
      month,
      avgHours: Math.round((data.totalHours / data.count) * 10) / 10,
    }))
    .slice(-6);
}

export function buildTicketLocations(tickets: GaiiaTicket[]): TicketLocation[] {
  return tickets
    .filter((t) => {
      const s = (t.status || "").toUpperCase();
      return (s === "OPEN" || s === "IN_PROGRESS") &&
        t.account?.physicalAddress?.latitude &&
        t.account?.physicalAddress?.longitude;
    })
    .slice(0, 50)
    .map((t) => ({
      id: t.id,
      subject: t.subject || "Untitled",
      priority: (t.priority || "normal").toLowerCase(),
      lat: t.account!.physicalAddress!.latitude!,
      lng: t.account!.physicalAddress!.longitude!,
      accountName: t.account?.name || "",
    }));
}

// ── Order Transformers ───────────────────────────────────────────────────────

export interface GaiiaOrder {
  id: string;
  orderNumber?: string;
  status?: string;
  createdAt?: string;
  completedAt?: string;
  account?: { id: string; name: string };
}

export function transformOrder(raw: GaiiaOrder): Order {
  const status = (raw.status || "").toLowerCase();
  return {
    id: raw.id,
    account_id: raw.account?.id || "",
    account_name: raw.account?.name || "",
    type: "new_install", // orders don't always have type, default
    status: (status === "completed" ? "completed" :
             status === "cancelled" ? "cancelled" :
             status === "in_progress" ? "in_progress" : "pending") as Order["status"],
    created_at: raw.createdAt || "",
    completed_at: raw.completedAt || undefined,
    product_name: "",
  };
}

export function buildOrderStatus(counts: Record<string, number>): OrderStatusData[] {
  return Object.entries(counts).map(([status, count]) => ({
    status: status.charAt(0).toUpperCase() + status.slice(1).toLowerCase().replace(/_/g, " "),
    count,
  }));
}

// ── Inventory Transformers ───────────────────────────────────────────────────

export interface GaiiaInventoryLocation {
  id: string;
  name: string;
  address?: {
    latitude?: number;
    longitude?: number;
    line1?: string;
    locality?: string;
    region?: string;
  };
}

export function transformInventoryLocation(raw: GaiiaInventoryLocation): NetworkSite | null {
  if (!raw.address?.latitude || !raw.address?.longitude) return null;

  return {
    id: raw.id,
    name: raw.name,
    type: "fiber_hut", // default, no type info from API
    lat: raw.address.latitude,
    lng: raw.address.longitude,
    address: [raw.address.line1, raw.address.locality, raw.address.region].filter(Boolean).join(", "),
    equipmentCount: 0,
  };
}

// ── KPI Builder ──────────────────────────────────────────────────────────────

export function buildKPIs(params: {
  activeCount: number;
  suspendedCount: number;
  pendingCount: number;
  cancelledCount: number;
  openTickets: number;
  inProgressTickets: number;
  pendingOrders: number;
  overdueInvoiceCount: number;
  overdueAmount: number;
  mrr: number;
  newInstalls: number;
  disconnects: number;
}): KPIData {
  const totalActive = params.activeCount;
  const totalAll = totalActive + params.cancelledCount;
  const arpu = totalActive > 0 ? Math.round((params.mrr / totalActive) * 100) / 100 : 0;
  const netAdds = params.newInstalls - params.disconnects;

  return {
    totalSubscribers: totalActive,
    mrr: params.mrr,
    openTickets: params.openTickets + params.inProgressTickets,
    pendingOrders: params.pendingOrders,
    overdueInvoices: params.overdueInvoiceCount,
    overdueAmount: params.overdueAmount,
    churnCount: params.cancelledCount,
    churnRate: totalAll > 0 ? Number(((params.cancelledCount / totalAll) * 100).toFixed(1)) : 0,
    arpu,
    netAdds,
    newInstalls: params.newInstalls,
    disconnects: params.disconnects,
  };
}
