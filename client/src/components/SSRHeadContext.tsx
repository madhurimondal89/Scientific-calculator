import { createContext, useContext } from "react";

export interface SSRHeadData {
  title?: string;
  description?: string;
  canonical?: string;
  keywords?: string;
  robots?: string;
  ogType?: string;
  ogImage?: string;
  schemas: Array<object | object[]>;
}

const SSRHeadContext = createContext<SSRHeadData | null>(null);

export const SSRHeadProvider = SSRHeadContext.Provider;

export function useSSRHead(): SSRHeadData | null {
  return useContext(SSRHeadContext);
}
