import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { TICKETS_COUNT, TICKETS_LIST } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action, filter } = await request.json();

    if (action === "counts") {
      const statuses = ["OPEN", "IN_PROGRESS", "CLOSED"];
      const results: Record<string, number> = {};
      for (const status of statuses) {
        try {
          const result = await gaiiaQuery(instanceUrl, apiKey, TICKETS_COUNT, {
            first: 1,
            filter: { status },
          });
          results[status] = result.data.tickets.totalCount;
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
        TICKETS_LIST,
        { filter },
        "tickets",
        250,
        2000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    if (action === "recent") {
      const result = await gaiiaQuery(instanceUrl, apiKey, TICKETS_LIST, {
        first: 5,
        filter: { status: "OPEN" },
      });
      return NextResponse.json({ nodes: result.data.tickets.nodes });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
