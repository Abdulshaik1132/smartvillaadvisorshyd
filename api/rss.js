const BASE_URL = "https://smartvillaadvisorshyd.vercel.app";
const SANITY_PROJECT_ID = "unz1zgnm";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

const STATIC_ITEMS = [
  ["Home — Smart Villa Advisors Hyd", "", "Luxury gated community villas and real estate advisory in South Hyderabad.", "Main"],
  ["About Us — Smart Villa Advisors Hyd", "about.html", "Your trusted real estate advisory across Shamshabad, Tukkuguda, Maheshwaram, and Kongara Kalan.", "Main"],
  ["Villa Projects — South Hyderabad", "villas.html", "Explore curated HMDA & TS-RERA approved gated community villa projects in South Hyderabad.", "Villa Projects"],
  ["Find Your Villa — Search by Location & Budget", "find-your-villa.html", "Filter luxury gated villas in South Hyderabad by your preferred location and budget.", "Main"],
  ["Services — Smart Villa Advisors Hyd", "services.html", "Property advisory, home loan assistance, new launch offers, site visits, resale, rental, and NRI services.", "Services"],
  ["Blog — Villa Insights & Buying Guides", "blog.html", "Market insights, buying guides, and legal checklists for South Hyderabad villa buyers.", "Blog"],
  ["Contact Us — Book a Site Visit", "contact.html", "Contact Smart Villa Advisors Hyd (Shamshabad, Hyderabad 501218) to schedule a guided site visit.", "Main"],
  ["Autumn Villa — Maheshwaram", "autumn-villa.html", "23-acre gated community with 182 duplex villas (267–400 sq. yds) near ORR Exit 14.", "Villa Projects"],
  ["Subishi Nirvana — Kalvakole / Pendyal Corridor", "subishi-nirvana.html", "4 BHK luxury villas by Subishi Infra. RERA P02400011414, HMDA 2402/HMDA/SWDL/2026.", "Villa Projects"],
  ["Constella Villas — Tukkuguda", "constella-villas.html", "Low-density gated community villas near ORR Exit 14 and Shamshabad Airport.", "Villa Projects"],
  ["Vertex Florenza — Tukkuguda", "vertex-florenza.html", "Premium gated duplex villas with landscaped open spaces and clubhouse amenities.", "Villa Projects"],
  ["Vertex Viva Calista — Tukkuguda", "vertex-viva-calista.html", "Spacious gated community villas in the fast-growing Tukkuguda corridor.", "Villa Projects"],
  ["Riddhi Laxman County — Tukkuguda, Mankhal", "riddhi-laxman-county.html", "HMDA & TS-RERA approved gated villa community near Shamshabad Airport and ORR.", "Villa Projects"],
  ["Kavuri Forest Nest — Immaguda, Tukkuguda", "kavuri-forest-nest.html", "Eco-luxury nature-themed gated community villas surrounded by greenery.", "Villa Projects"],
  ["Anvay Avillas — Kongara Kalan", "anvay-avillas.html", "Gated community villas along the Kongara Kalan and Future City corridor.", "Villa Projects"],
  ["Subishi Breeze — Dubbacherla, Mansanpalle", "subishi-breeze.html", "~90-acre low-density gated community with 528 luxury 4 BHK villas (400 & 800 sq. yds). RERA P02400011055.", "Villa Projects"],
  ["Subishi Serenity Homes — Maheshwaram", "subishi-serenity.html", "~53-acre gated community with 272–273 luxury 4 BHK triplex villas. RERA P02400009573.", "Villa Projects"],
  ["Subishi Sierra — South Hyderabad", "subishi-sierra.html", "~36-acre gated community with 336 premium 4 BHK villas (~300 sq. yds, ~3,600 sq. ft.). RERA P02400011199.", "Villa Projects"]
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
  const now = new Date().toUTCString();
  let blogItems = "";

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
      blogItems = posts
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
    // Keep static pages valid if Sanity is temporarily unreachable
  }

  const staticXml = STATIC_ITEMS.map(([title, path, desc, cat]) => {
    const link = `${BASE_URL}/${path}`;
    return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(desc)}</description>
      <category>${escapeXml(cat)}</category>
      <pubDate>${now}</pubDate>
    </item>`;
  }).join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Smart Villa Advisors Hyd — Complete Site &amp; Blog Feed</title>
    <link>${BASE_URL}</link>
    <description>Luxury gated community villa projects, services, market guides, and buying checklists across South Hyderabad.</description>
    <language>en-in</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${blogItems ? blogItems + "\n" : ""}${staticXml}
  </channel>
</rss>
`;

  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=86400");
  res.status(200).send(rss);
};
