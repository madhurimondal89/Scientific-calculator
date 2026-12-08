import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { calculators, calculatorCategories } from "@shared/schema";

function categoryToSlug(category: string): string {
  return category.toLowerCase().replace(/\s+&\s+/g, "-").replace(/\s+/g, "-");
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

interface SSRHeadData {
  title?: string;
  description?: string;
  canonical?: string;
  keywords?: string;
  robots?: string;
  ogType?: string;
  ogImage?: string;
  schemas: Array<object | object[]>;
}

function buildHeadTags(head: SSRHeadData): string {
  const tags: string[] = [];

  if (head.robots) {
    tags.push(`<meta name="robots" content="${escapeAttr(head.robots)}" />`);
  }
  if (head.keywords) {
    tags.push(`<meta name="keywords" content="${escapeAttr(head.keywords)}" />`);
  }
  if (head.canonical) {
    tags.push(`<link rel="canonical" href="${escapeAttr(head.canonical)}" />`);
    tags.push(`<meta property="og:url" content="${escapeAttr(head.canonical)}" />`);
  }
  if (head.title) {
    tags.push(`<meta property="og:title" content="${escapeAttr(head.title)}" />`);
    tags.push(`<meta name="twitter:title" content="${escapeAttr(head.title)}" />`);
  }
  if (head.description) {
    tags.push(`<meta property="og:description" content="${escapeAttr(head.description)}" />`);
    tags.push(`<meta name="twitter:description" content="${escapeAttr(head.description)}" />`);
  }
  if (head.ogType) {
    tags.push(`<meta property="og:type" content="${escapeAttr(head.ogType)}" />`);
  }
  if (head.ogImage) {
    tags.push(`<meta property="og:image" content="${escapeAttr(head.ogImage)}" />`);
    tags.push(`<meta name="twitter:image" content="${escapeAttr(head.ogImage)}" />`);
  }
  tags.push(`<meta property="og:site_name" content="CalculatorFree.in" />`);
  tags.push(`<meta name="twitter:card" content="summary_large_image" />`);

  if (head.schemas.length > 0) {
    const flatSchemas = head.schemas.flat();
    const jsonLd = JSON.stringify(flatSchemas).replace(/<\/script>/gi, "<\\/script>");
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join("\n    ");
}

function injectIntoTemplate(template: string, html: string, head: SSRHeadData): string {
  let out = template;

  if (head.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(head.title)}</title>`);
  }
  if (head.description) {
    out = out.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeAttr(head.description)}" />`
    );
  }

  const extraHead = buildHeadTags(head);
  out = out.replace("</head>", `    ${extraHead}\n  </head>`);
  out = out.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  return out;
}

async function main() {
  const rootDir = path.resolve(import.meta.dirname, "..");
  const distPublic = path.resolve(rootDir, "dist", "public");
  const ssrEntryPath = path.resolve(rootDir, "dist", "ssr", "entry-server.js");

  const template = fs.readFileSync(path.join(distPublic, "index.html"), "utf-8");
  const { render } = (await import(pathToFileURL(ssrEntryPath).href)) as {
    render: (url: string) => { html: string; head: SSRHeadData };
  };

  const routes: string[] = [
    "/",
    ...calculatorCategories.map((cat) => `/category/${categoryToSlug(cat)}`),
    ...calculators.map((c) => c.path),
  ];

  let renderedCount = 0;
  let failedCount = 0;

  for (const route of routes) {
    try {
      const { html, head } = render(route);
      const fullHtml = injectIntoTemplate(template, html, head);
      const outFile =
        route === "/"
          ? path.join(distPublic, "index.html")
          : path.join(distPublic, route.replace(/^\//, ""), "index.html");

      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, fullHtml, "utf-8");
      renderedCount++;
    } catch (err) {
      failedCount++;
      console.error(`[prerender] Failed route ${route}:`, err);
    }
  }

  // Also render a 404.html page with noindex
  try {
    const { html, head } = render("/__404__");
    head.title = head.title || "404 Page Not Found | CalculatorFree.in";
    head.robots = "noindex, nofollow";
    const full404 = injectIntoTemplate(template, html, head);
    fs.writeFileSync(path.join(distPublic, "404.html"), full404, "utf-8");
  } catch (err) {
    console.error("[prerender] Failed 404.html:", err);
  }

  // Clean up temporary SSR bundle
  fs.rmSync(path.resolve(rootDir, "dist", "ssr"), { recursive: true, force: true });

  console.log(`[prerender] Done: ${renderedCount} routes rendered, ${failedCount} failed.`);
  if (failedCount > 0) {
    process.exit(1);
  }
}

main();
