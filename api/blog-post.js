const fs = require("fs");
const path = require("path");

const BASE_URL = "https://smartvillaadvisorshyd.vercel.app";
const SANITY_PROJECT_ID = "unz1zgnm";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";
const FALLBACK_IMAGE = `${BASE_URL}/assets/images/villa-kokapet.jpg`;

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

module.exports = async (req, res) => {
  const rawSlug = (req.query && req.query.slug) ? String(req.query.slug) : "";
  const slug = rawSlug.replace(/[^a-zA-Z0-9\-_]/g, "");

  let html = "";
  try {
    html = fs.readFileSync(path.join(process.cwd(), "blog-post.html"), "utf8");
  } catch (err) {
    res.status(500).send("Unable to load blog-post template.");
    return;
  }

  let title = "Smart Villa Advisors Hyd — Blog Article";
  let desc = "Luxury gated community villa insights, buying guides, and market updates across South Hyderabad.";
  let image = FALLBACK_IMAGE;
  let canonical = slug ? `${BASE_URL}/blog-post.html/${slug}` : `${BASE_URL}/blog.html`;

  if (slug) {
    try {
      const groq = `*[_type == "post" && slug.current == "${slug}"][0]{
        title,
        excerpt,
        "imageUrl": mainImage.asset->url,
        seo
      }`;
      const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const post = data && data.result;
        if (post) {
          title = (post.seo && post.seo.metaTitle) || `${post.title} | Smart Villa Advisors Hyd`;
          desc = (post.seo && post.seo.metaDescription) || post.excerpt || desc;
          if (post.imageUrl) {
            image = `${post.imageUrl}?w=1200&h=630&fit=crop&auto=format`;
          }
        }
      }
    } catch (err) {
      // Keep fallback meta tags if Sanity is temporarily unreachable
    }
  }

  const ogTags = `  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Smart Villa Advisors Hyd">
  <meta property="og:title" content="${escapeAttr(title)}">
  <meta property="og:description" content="${escapeAttr(desc)}">
  <meta property="og:url" content="${escapeAttr(canonical)}">
  <meta property="og:image" content="${escapeAttr(image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeAttr(title)}">
  <meta name="twitter:description" content="${escapeAttr(desc)}">
  <meta name="twitter:image" content="${escapeAttr(image)}">`;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`);
  html = html.replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${escapeAttr(desc)}">`);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${escapeAttr(canonical)}">`);
  html = html.replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, "");
  html = html.replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, "");
  html = html.replace("</head>", `${ogTags}\n</head>`);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=3600");
  res.status(200).send(html);
};
