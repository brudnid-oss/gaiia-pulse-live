import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { INVENTORY_ITEMS, INVENTORY_LOCATIONS } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action } = await request.json();

    if (action === "items") {
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        INVENTORY_ITEMS,
        {},
        "inventoryItems",
        250,
        5000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    if (action === "locations") {
      const result = await gaiiaQuery(instanceUrl, apiKey, INVENTORY_LOCATIONS, { first: 250 });
      return NextResponse.json({
        nodes: result.data.inventoryLocations.nodes,
        totalCount: result.data.inventoryLocations.totalCount,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
