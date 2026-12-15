import { API_BASE_URL } from "../services/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://thepowertrainer.cloud";

// Served at /sitemap.xml. A route handler (not app/sitemap.ts) because the
// human-readable /sitemap page already owns the "sitemap" metadata slot.
// Regenerated at most once an hour; never fails if the API is unreachable.
export const revalidate = 3600;

const STATIC_ROUTES = [
  "",
  "/search",
  "/about",
  "/careers",
  "/press",
  "/help/faq",
  "/help/shipping",
  "/help/returns",
  "/help/cancellation",
  "/help/payments",
  "/privacy",
  "/delete-account",
  "/terms",
  "/sitemap",
];

type Entity = { _id?: string; id?: string; updatedAt?: string; isActive?: boolean };
type Entry = { loc: string; lastmod?: string; changefreq: string; priority: number };

async function fetchList(path: string): Promise<Entity[]> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return [];
    const json: unknown = await res.json();
    const data = (json as { data?: unknown })?.data ?? json;
    if (Array.isArray(data)) return data as Entity[];
    const items = (data as { items?: unknown })?.items ?? (data as { products?: unknown })?.products;
    return Array.isArray(items) ? (items as Entity[]) : [];
  } catch {
    return [];
  }
}

function toEntries(items: Entity[], prefix: string, priority: number): Entry[] {
  return items
    .filter((i) => (i._id || i.id) && i.isActive !== false)
    .map((i) => ({
      loc: `${SITE_URL}${prefix}/${encodeURIComponent(String(i._id ?? i.id))}`,
      lastmod: i.updatedAt ? new Date(i.updatedAt).toISOString() : undefined,
      changefreq: "weekly",
      priority,
    }));
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET(): Promise<Response> {
  const [products, categories] = await Promise.all([fetchList("/products"), fetchList("/categories")]);
  const now = new Date().toISOString();
  const entries: Entry[] = [
    ...STATIC_ROUTES.map((path) => ({
      loc: `${SITE_URL}${path}`,
      lastmod: now,
      changefreq: path === "" ? "daily" : "monthly",
      priority: path === "" ? 1 : 0.5,
    })),
    ...toEntries(categories, "/category", 0.7),
    ...toEntries(products, "/product", 0.8),
  ];

  const urls = entries
    .map(
      (e) =>
        `  <url><loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}` +
        `<changefreq>${e.changefreq}</changefreq><priority>${e.priority.toFixed(1)}</priority></url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
