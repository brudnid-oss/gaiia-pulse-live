import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { WORK_ORDERS_COUNT, WORK_ORDERS_LIST } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action, filter } = await request.json();

    if (action === "counts") {
      const statuses = ["UNASSIGNED", "PENDING", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
      const results: Record<string, number> = {};
      for (const status of statuses) {
        try {
          const result = await gaiiaQuery(instanceUrl, apiKey, WORK_ORDERS_COUNT, {
            first: 1,
            filter: { status },
          });
          results[status] = result.data.workOrders.totalCount;
        } catch {
          results[status] = 0;
        }
      }
      return NextResponse.json({ counts: results });
    }

    if (action === "list") {
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        WORK_ORDERS_LIST,
        { filter },
        "workOrders",
        250,
        2000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
