import { gaiiaQuery, RateLimitError } from "./gaiia-graphql";

export async function fetchAllPages<T>(
  instanceUrl: string,
  apiKey: string,
  query: string,
  variables: Record<string, any>,
  connectionField: string,
  pageSize: number = 250,
  maxRecords: number = 5000,
): Promise<{ nodes: T[]; totalCount: number }> {
  const allNodes: T[] = [];
  let cursor: string | null = null;
  let totalCount = 0;

  while (allNodes.length < maxRecords) {
    try {
      const result: any = await gaiiaQuery(instanceUrl, apiKey, query, {
        ...variables,
        first: pageSize,
        after: cursor,
      });

      const connection = result.data[connectionField];
      totalCount = connection.totalCount;
      allNodes.push(...connection.nodes);

      if (!connection.pageInfo.hasNextPage) break;
      cursor = connection.pageInfo.endCursor;

      // Respect rate limits
      if (result.rateLimitRemaining !== undefined && result.rateLimitRemaining < 50) {
        await new Promise((r) => setTimeout(r, 2000));
      } else {
        await new Promise((r) => setTimeout(r, 150));
      }
    } catch (error) {
      if (error instanceof RateLimitError && error.retryAt) {
        const waitMs = Math.max(0, new Date(error.retryAt).getTime() - Date.now());
        await new Promise((r) => setTimeout(r, Math.min(waitMs, 30000)));
        continue; // retry the same page
      }
      throw error;
    }
  }

  return { nodes: allNodes, totalCount };
}
