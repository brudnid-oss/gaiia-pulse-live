"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export interface SchemaInfo {
  availableQueries: string[];
  accountFields: string[];
  invoiceFields: string[];
  ticketFields: string[];
  orderFields: string[];
  inventoryItemFields: string[];
  workOrderFields: string[];
  billingSubFields: string[];
  productFields: string[];
}

export interface GaiiaConnectionState {
  instanceUrl: string | null;
  apiKey: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  useMockData: boolean;
  schema: SchemaInfo | null;
  error: string | null;
}

interface GaiiaConnectionContextType extends GaiiaConnectionState {
  connect: (instanceUrl: string, apiKey: string) => Promise<boolean>;
  disconnect: () => void;
  setUseMockData: (value: boolean) => void;
}

const GaiiaConnectionContext = createContext<GaiiaConnectionContextType | null>(null);

function extractFieldNames(typeInfo: any): string[] {
  if (!typeInfo?.fields) return [];
  return typeInfo.fields.map((f: any) => f.name);
}

export function GaiiaConnectionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GaiiaConnectionState>({
    instanceUrl: null,
    apiKey: null,
    isConnected: false,
    isConnecting: false,
    useMockData: false,
    schema: null,
    error: null,
  });

  const connect = useCallback(async (instanceUrl: string, apiKey: string): Promise<boolean> => {
    setState((s) => ({ ...s, isConnecting: true, error: null }));

    try {
      // Step 1: Test connection
      const testRes = await fetch("/api/gaiia/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instanceUrl, apiKey, action: "test" }),
      });
      const testData = await testRes.json();

      if (testData.error) {
        setState((s) => ({ ...s, isConnecting: false, error: testData.error }));
        return false;
      }

      // Step 2: Run introspection
      const introRes = await fetch("/api/gaiia/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instanceUrl, apiKey, action: "introspect" }),
      });
      const introData = await introRes.json();

      const schemaData = introData.data || {};
      const schema: SchemaInfo = {
        availableQueries: schemaData.rootQueries?.__schema?.queryType?.fields?.map((f: any) => f.name) || [],
        accountFields: extractFieldNames(schemaData.accountType),
        invoiceFields: extractFieldNames(schemaData.invoiceType),
        ticketFields: extractFieldNames(schemaData.ticketType),
        orderFields: extractFieldNames(schemaData.orderType),
        inventoryItemFields: extractFieldNames(schemaData.inventoryItemType),
        workOrderFields: extractFieldNames(schemaData.workOrderType),
        billingSubFields: extractFieldNames(schemaData.billingSubType),
        productFields: extractFieldNames(schemaData.productType),
      };

      setState({
        instanceUrl,
        apiKey,
        isConnected: true,
        isConnecting: false,
        useMockData: false,
        schema,
        error: null,
      });

      return true;
    } catch {
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: "Could not reach the server. Check the URL and try again.",
      }));
      return false;
    }
  }, []);

  const disconnect = useCallback(() => {
    setState({
      instanceUrl: null,
      apiKey: null,
      isConnected: false,
      isConnecting: false,
      useMockData: false,
      schema: null,
      error: null,
    });
  }, []);

  const setUseMockData = useCallback((value: boolean) => {
    setState((s) => ({ ...s, useMockData: value }));
  }, []);

  return (
    <GaiiaConnectionContext.Provider value={{ ...state, connect, disconnect, setUseMockData }}>
      {children}
    </GaiiaConnectionContext.Provider>
  );
}

export function useGaiiaConnection() {
  const ctx = useContext(GaiiaConnectionContext);
  if (!ctx) throw new Error("useGaiiaConnection must be used within GaiiaConnectionProvider");
  return ctx;
}
