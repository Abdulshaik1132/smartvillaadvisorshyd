const BASE_URL = "https://smartvillaadvisorshyd.vercel.app";
const SANITY_PROJECT_ID = "unz1zgnm";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

const STATIC_PAGES = [
  ["", "1.0", "weekly"],
  ["villas.html", "0.9", "weekly"],
  ["find-your-villa.html", "0.9", "weekly"],
  ["services.html", "0.8", "monthly"],
  ["blog.html", "0.8", "daily"],
  ["about.html", "0.7", "monthly"],
  ["contact.html", "0.8", "monthly"],
  ["autumn-villa.html", "0.9", "weekly"],
  ["anvay-avillas.html", "0.9", "weekly"],
  ["constella-villas.html", "0.9", "weekly"],
  ["vertex-florenza.html", "0.9", "weekly"],
  ["vertex-viva-calista.html", "0.9", "weekly"],
  ["riddhi-laxman-county.html", "0.9", "weekly"],
  ["kavuri-forest-nest.html", "0.9", "weekly"],
  ["subishi-nirvana.html", "0.9", "weekly"],
  ["subishi-breeze.html", "0.9", "weekly"],
  ["subishi-serenity.html", "0.9", "weekly"],
  ["subishi-sierra.html", "0.9", "weekly"],
];

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

module.exports = async (req, res) => {
  const today = new Date().toISOString().split("T")[0];
  let postEntries = "";

  try {
    const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc){"slug": slug.current, _updatedAt, publishedAt}`;
    const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      const posts = Array.isArray(data.result) ? data.result : [];
      postEntries = posts
        .map((p) => {
          const lastmod = (p._updatedAt || p.publishedAt || today).split("T")[0];
          const loc = `${BASE_URL}/blog-post.html/${encodeURIComponent(p.slug)}`;
          return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
        })
        .join("\n");
    }
  } catch (err) {
    // Fall back to static pages if Sanity is temporarily unreachable
  }

  const staticEntries = STATIC_PAGES.map(
    ([path, priority, changefreq]) =>
      `  <url>\n    <loc>${escapeXml(`${BASE_URL}/${path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${staticEntries}${postEntries ? "\n" + postEntries : ""}\n</urlset>\n`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(xml);
};
