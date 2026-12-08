import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { type Server } from "http";
import { calculators, calculatorCategories } from "@shared/schema";

const validRoutes = new Set<string>([
  "/",
  ...calculatorCategories.map(
    (cat) => `/category/${cat.toLowerCase().replace(/\s+&\s+/g, "-").replace(/\s+/g, "-")}`
  ),
  ...calculators.map((c) => c.path),
]);

function normalizeRoutePath(reqPath: string): string {
  if (reqPath.length > 1 && reqPath.endsWith("/")) {
    return reqPath.slice(0, -1);
  }
  return reqPath;
}

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export async function setupVite(app: Express, server: Server) {
  const { createServer: createViteServer, createLogger } = await import("vite");
  const viteConfigPath = path.resolve(import.meta.dirname, "..", "vite.config.ts");
  const viteConfig = (await import(viteConfigPath)).default;
  const viteLogger = createLogger();

  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${Math.random().toString(36).substring(2)}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath = path.resolve(import.meta.dirname, "public");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(
    express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "public, max-age=3600");
        } else {
          res.setHeader("Cache-Control", "public, max-age=86400");
        }
      },
    })
  );

  // Serve prerendered HTML for known routes; return 404 for unknown routes
  app.get("*", (req, res) => {
    const normalized = normalizeRoutePath(req.originalUrl.split("?")[0]);
    if (!validRoutes.has(normalized)) {
      const notFoundFile = path.resolve(distPath, "404.html");
      if (fs.existsSync(notFoundFile)) {
        return res.status(404).sendFile(notFoundFile);
      }
      return res.status(404).sendFile(path.resolve(distPath, "index.html"));
    }

    const routeHtml =
      normalized === "/"
        ? path.resolve(distPath, "index.html")
        : path.resolve(distPath, normalized.replace(/^\//, ""), "index.html");

    if (fs.existsSync(routeHtml)) {
      return res.sendFile(routeHtml);
    }

    return res.sendFile(path.resolve(distPath, "index.html"));
  });
}
