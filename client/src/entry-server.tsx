import { renderToString } from "react-dom/server";
import App from "./App";
import { SSRHeadProvider, type SSRHeadData } from "./components/SSRHeadContext";

export function render(url: string): { html: string; head: SSRHeadData } {
  const head: SSRHeadData = { schemas: [] };
  const html = renderToString(
    <SSRHeadProvider value={head}>
      <App ssrPath={url} />
    </SSRHeadProvider>
  );
  return { html, head };
}
