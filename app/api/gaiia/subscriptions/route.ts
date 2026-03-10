import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { BILLING_SUBSCRIPTIONS, PRODUCTS_LIST } from "@/lib/gaiia-queries";
import { fetchAllPages } from "@/lib/pagination";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action } = await request.json();

    if (action === "list") {
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        BILLING_SUBSCRIPTIONS,
        {},
        "billingSubscriptions",
        250,
        5000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    if (action === "products") {
      const result = await gaiiaQuery(instanceUrl, apiKey, PRODUCTS_LIST, { first: 250 });
      return NextResponse.json({
        nodes: result.data.products.nodes,
        totalCount: result.data.products.totalCount,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
