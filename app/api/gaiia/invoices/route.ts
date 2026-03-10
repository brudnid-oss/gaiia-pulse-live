import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { INVOICES_COUNT, INVOICES_LIST } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action, filter } = await request.json();

    if (action === "list") {
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        INVOICES_LIST,
        { filter },
        "invoices",
        250,
        5000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    if (action === "counts") {
      // Try to get counts by various statuses
      const statusFilters = [
        { key: "paid", filter: { status: "PAID" } },
        { key: "unpaid", filter: { status: "UNPAID" } },
        { key: "overdue", filter: { status: "PAST_DUE" } },
        { key: "void", filter: { status: "VOID" } },
      ];

      const results: Record<string, number> = {};
      for (const { key, filter: f } of statusFilters) {
        try {
          const result = await gaiiaQuery(instanceUrl, apiKey, INVOICES_COUNT, {
            first: 1,
            filter: f,
          });
          results[key] = result.data.invoices.totalCount;
        } catch {
          results[key] = 0;
        }
      }
      return NextResponse.json({ counts: results });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
