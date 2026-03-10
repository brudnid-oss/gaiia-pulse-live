import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { ORDERS_COUNT, ORDERS_LIST } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action, filter } = await request.json();

    if (action === "counts") {
      // Get total orders count — status breakdown done client-side
      const result = await gaiiaQuery(instanceUrl, apiKey, ORDERS_COUNT, {
        first: 1,
        filter,
      });
      return NextResponse.json({ totalCount: result.data.orders.totalCount });
    }

    if (action === "list") {
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        ORDERS_LIST,
        { filter },
        "orders",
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
