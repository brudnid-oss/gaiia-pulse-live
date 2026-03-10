import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { fetchAllPages } from "@/lib/pagination";
import { ACCOUNTS_COUNT, ACCOUNTS_FULL } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action, filter } = await request.json();

    if (action === "counts") {
      // Fetch counts for each status type in parallel
      const statuses = ["ACTIVE", "SUSPENDED", "PENDING", "INACTIVE"];
      const results = await Promise.all(
        statuses.map(async (statusType) => {
          const result = await gaiiaQuery(instanceUrl, apiKey, ACCOUNTS_COUNT, {
            first: 1,
            filter: { statusType },
          });
          return { statusType, count: result.data.accounts.totalCount };
        }),
      );

      const counts: Record<string, number> = {};
      for (const r of results) counts[r.statusType] = r.count;
      return NextResponse.json({ counts });
    }

    if (action === "full") {
      // Fetch full account list for map + account issues
      const { nodes, totalCount } = await fetchAllPages(
        instanceUrl,
        apiKey,
        ACCOUNTS_FULL,
        {},
        "accounts",
        250,
        5000,
      );
      return NextResponse.json({ nodes, totalCount });
    }

    if (action === "noPaymentCount") {
      // Count accounts without payment methods by fetching a sample
      // (gaiia may not have a direct filter for this)
      const result = await gaiiaQuery(instanceUrl, apiKey, ACCOUNTS_COUNT, {
        first: 1,
        filter: { statusType: "ACTIVE" },
      });
      // We'll derive this from the full list client-side
      return NextResponse.json({ totalActive: result.data.accounts.totalCount });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
