const BASE_URL = "https://smartvillaadvisorshyd.vercel.app";
const SANITY_PROJECT_ID = "unz1zgnm";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

module.exports = async (req, res) => {
  let items = "";

  try {
    const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc)[0...50]{
      title,
      "slug": slug.current,
      excerpt,
      category,
      publishedAt,
      _updatedAt
    }`;
    const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      const posts = Array.isArray(data.result) ? data.result : [];
      items = posts
        .map((p) => {
          const link = `${BASE_URL}/blog-post.html/${encodeURIComponent(p.slug)}`;
          const pubDate = new Date(p.publishedAt || p._updatedAt || Date.now()).toUTCString();
          return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(p.excerpt || p.title)}</description>
      ${p.category ? `<category>${escapeXml(p.category)}</category>` : ""}
      <pubDate>${pubDate}</pubDate>
    </item>`;
        })
        .join("\n");
    }
  } catch (err) {
    // Return valid empty channel if Sanity is temporarily unreachable
  }

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Smart Villa Advisors Hyd — Blog &amp; Villa Insights</title>
    <link>${BASE_URL}</link>
    <description>Luxury gated community villa projects, market guides, and buying checklists across South Hyderabad (Shamshabad, Tukkuguda, Maheshwaram, Kongara Kalan).</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=86400");
  res.status(200).send(rss);
};
