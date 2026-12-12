// GET /sitemap.xml (rewritten here in vercel.json)
// Vercel serverless function: lists the site's public pages plus every
// product, read live from the backend, so new products appear without a
// redeploy. Product images are included so they can show in Google Images.

const SITE_URL = (process.env.VITE_SITE_URL || "https://krishnatapestry.com").replace(/\/$/, "");
const BACKEND_URL = (process.env.BACKEND_URL || process.env.VITE_BACKEND_URL || "").replace(/\/$/, "");

const STATIC_PAGES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/collection", changefreq: "daily", priority: "0.9" },
  { path: "/about", changefreq: "monthly", priority: "0.6" },
  { path: "/contact", changefreq: "monthly", priority: "0.6" },
  { path: "/faq", changefreq: "monthly", priority: "0.5" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.2" },
  { path: "/terms", changefreq: "yearly", priority: "0.2" },
];

const xml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const isoDate = (ms) => {
  const d = new Date(Number(ms));
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};

export const fetchProducts = async (fetchImpl = fetch) => {
  if (!BACKEND_URL) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetchImpl(`${BACKEND_URL}/api/product/list`, { signal: controller.signal });
    const data = await res.json();
    return data?.success && Array.isArray(data.message) ? data.message : [];
  } catch {
    return []; // backend unreachable: still serve the static pages
  } finally {
    clearTimeout(timer);
  }
};

export const buildSitemap = (products) => {
  const urls = STATIC_PAGES.map(
    (p) => `  <url>
    <loc>${xml(SITE_URL + p.path)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
  );
  for (const product of products) {
    if (!product?._id) continue;
    const lastmod = isoDate(product.date);
    const images = (Array.isArray(product.image) ? product.image : [])
      .filter((src) => typeof src === "string" && /^https?:\/\//.test(src))
      .slice(0, 4)
      .map(
        (src) => `
    <image:image>
      <image:loc>${xml(src)}</image:loc>
    </image:image>`
      )
      .join("");
    urls.push(`  <url>
    <loc>${xml(`${SITE_URL}/collection/${product._id}`)}</loc>${lastmod ? `
    <lastmod>${lastmod}</lastmod>` : ""}
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${images}
  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
};

export default async function handler(req, res) {
  const products = await fetchProducts();
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  // Cache at Vercel's edge for an hour; serve the old copy while refreshing.
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(buildSitemap(products));
}
