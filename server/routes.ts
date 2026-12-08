import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateSitemap } from "./sitemap";
import { calculators, calculatorCategories } from "@shared/schema";

const SITE_URL = "https://scientific.calculatorfree.in";

function categoryToSlug(category: string): string {
  return category.toLowerCase().replace(/\s+&\s+/g, "-").replace(/\s+/g, "-");
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Sitemap.xml route
  app.get("/sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.send(generateSitemap());
  });

  // Robots.txt route
  app.get("/robots.txt", (_req, res) => {
    const robotsTxt = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

    res.header("Content-Type", "text/plain; charset=utf-8");
    res.send(robotsTxt);
  });

  // llms.txt route for AI crawlers and LLMs
  app.get("/llms.txt", (_req, res) => {
    const categoryLines = calculatorCategories
      .map((cat) => {
        const slug = categoryToSlug(cat);
        const count = calculators.filter((c) => c.category === cat).length;
        return `- [${cat} Calculators (${count})](${SITE_URL}/category/${slug})`;
      })
      .join("\n");

    const calcLines = calculators
      .map((c) => `- [${c.title}](${SITE_URL}${c.path}): ${c.description}`)
      .join("\n");

    const llmsTxt = `# Engineering & Science Calculator Hub (scientific.calculatorfree.in)

> Free, professional online engineering and science calculators for electrical, AC circuits, electronics, wire & cable, power systems, motors, battery & energy, renewable energy, PCB design, RF, unit converters, mechanical, civil, and general science.

## Key Information
- Website: ${SITE_URL}
- Sitemap: ${SITE_URL}/sitemap.xml
- Total Calculators: ${calculators.length}
- Categories: ${calculatorCategories.length}

## Categories
${categoryLines}

## Calculators
${calcLines}
`;

    res.header("Content-Type", "text/plain; charset=utf-8");
    res.send(llmsTxt);
  });

  // put application routes here
  // prefix all routes with /api

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  const httpServer = createServer(app);

  return httpServer;
}
