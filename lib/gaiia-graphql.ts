// GraphQL client for gaiia API
// All calls go through Next.js API routes — this file is used server-side only

export class GaiiaApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "GaiiaApiError";
    this.code = code;
  }
}

export class RateLimitError extends GaiiaApiError {
  retryAt: string | null;
  constructor(message: string, retryAt?: string) {
    super(message, "RATE_LIMITED");
    this.name = "RateLimitError";
    this.retryAt = retryAt || null;
  }
}

export interface GaiiaQueryResult<T = any> {
  data: T;
  rateLimitRemaining?: number;
  rateLimitCost?: number;
}

export async function gaiiaQuery<T = any>(
  instanceUrl: string,
  apiKey: string,
  query: string,
  variables?: Record<string, any>,
): Promise<GaiiaQueryResult<T>> {
  const endpoint = `${instanceUrl.replace(/\/+$/, "")}/api/v1`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Gaiia-Api-Key": apiKey,
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const rateLimitRemaining = response.headers.get("X-Rate-Limit-Remaining");
    const rateLimitCost = response.headers.get("X-Rate-Limit-Cost");

    if (!response.ok && response.status === 401) {
      throw new GaiiaApiError("Invalid API key. Check your key and permissions.", "UNAUTHORIZED");
    }

    const json = await response.json();

    if (json.errors?.length) {
      const err = json.errors[0];
      if (err.extensions?.code === "RATE_LIMITED") {
        throw new RateLimitError(err.message, err.extensions.retryAt);
      }
      throw new GaiiaApiError(err.message, err.extensions?.code);
    }

    return {
      data: json.data as T,
      rateLimitRemaining: rateLimitRemaining ? parseInt(rateLimitRemaining, 10) : undefined,
      rateLimitCost: rateLimitCost ? parseInt(rateLimitCost, 10) : undefined,
    };
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof GaiiaApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new GaiiaApiError("Request timed out after 10 seconds", "TIMEOUT");
    }
    throw new GaiiaApiError(
      `Could not reach ${instanceUrl}. Check the URL and try again.`,
      "NETWORK_ERROR",
    );
  }
}
