import { NextResponse } from "next/server";
import { gaiiaQuery } from "@/lib/gaiia-graphql";
import { CONNECTION_TEST, SCHEMA_INTROSPECTION } from "@/lib/gaiia-queries";

export async function POST(request: Request) {
  try {
    const { instanceUrl, apiKey, action } = await request.json();

    if (!instanceUrl || !apiKey) {
      return NextResponse.json({ error: "Instance URL and API key are required" }, { status: 400 });
    }

    if (action === "test") {
      const result = await gaiiaQuery(instanceUrl, apiKey, CONNECTION_TEST);
      return NextResponse.json({ success: true, data: result.data });
    }

    if (action === "introspect") {
      const result = await gaiiaQuery(instanceUrl, apiKey, SCHEMA_INTROSPECTION);
      return NextResponse.json({ success: true, data: result.data });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Connection failed" });
  }
}
