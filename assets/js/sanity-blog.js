// Sanity CMS Integration for Smart Villa Advisors Hyd Blog
// Replace projectId with your Sanity Project ID (from manage.sanity.io)
const SANITY_CONFIG = {
  projectId: "unz1zgnm",
  dataset: "production",
  apiVersion: "2024-01-01"
};

function sanityQueryUrl(groq) {
  const { projectId, dataset, apiVersion } = SANITY_CONFIG;
  return `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(groq)}`;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPortableText(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .map((block) => {
      if (block._type === "image" && block.asset && block.asset.url) {
        const isAutumn = /autumn villa/i.test(block.alt || "");
        const imgStyle = isAutumn
          ? "width:100%;aspect-ratio:16/9;object-fit:cover;object-position:center;border-radius:12px;"
          : "width:100%;border-radius:12px;";
        return `<figure style="margin:2rem 0;"><img decoding="async" src="${escapeHtml(block.asset.url)}?w=1200&auto=format" alt="${escapeHtml(block.alt || "")}" style="${imgStyle}">${block.alt ? `<figcaption style="font-size:0.85rem;opacity:0.7;margin-top:0.45rem;text-align:center;">${escapeHtml(block.alt)}</figcaption>` : ""}</figure>`;
      }
      if (block._type !== "block" || !Array.isArray(block.children)) return "";
      const markDefs = Array.isArray(block.markDefs) ? block.markDefs : [];
      const text = block.children.map((child) => {
        let t = escapeHtml(child.text);
        if (Array.isArray(child.marks)) {
          child.marks.forEach((markKey) => {
            if (markKey === "strong") t = `<strong>${t}</strong>`;
            else if (markKey === "em") t = `<em>${t}</em>`;
            else if (markKey === "underline") t = `<u>${t}</u>`;
            else {
              const def = markDefs.find((d) => d._key === markKey);
              if (def && def._type === "link" && def.href) {
                t = `<a href="${escapeHtml(def.href)}" style="color:#9a7b45;text-decoration:underline;font-weight:500;">${t}</a>`;
              }
            }
          });
        }
        return t;
      }).join("");
      if (block.style === "h1") return `<h1 style="margin:1.75rem 0 0.75rem;">${text}</h1>`;
      if (block.style === "h2") return `<h2 style="margin:2rem 0 0.75rem;">${text}</h2>`;
      if (block.style === "h3") return `<h3 style="margin:1.5rem 0 0.5rem;">${text}</h3>`;
      if (block.style === "h4") return `<h4 style="margin:1.25rem 0 0.4rem;">${text}</h4>`;
      if (block.style === "blockquote") return `<blockquote style="border-left:3px solid #CDAD77;padding-left:1rem;margin:1.5rem 0;font-style:italic;opacity:0.9;">${text}</blockquote>`;
      return `<p style="margin:0 0 1.15rem;">${text}</p>`;
    })
    .join("\n");
}

function setMeta(name, content, isProperty) {
  if (!content) return;
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

async function loadBlogList() {
  const grid = document.getElementById("sanity-blog-grid");
  const status = document.getElementById("sanity-blog-status");
  if (!grid) return;

  if (!SANITY_CONFIG.projectId || SANITY_CONFIG.projectId === "YOUR_SANITY_PROJECT_ID") {
    if (status) {
      status.innerHTML = `<p style="text-align:center;opacity:0.85;">No blog posts yet. Connect your Sanity Project ID in <code>assets/js/sanity-blog.js</code> to display published articles here.</p>`;
    }
    return;
  }

  const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc){
    title,
    "slug": slug.current,
    author,
    category,
    publishedAt,
    excerpt,
    "imageUrl": mainImage.asset->url,
    "imageAlt": mainImage.alt
  }`;

  try {
    const res = await fetch("/api/blog");
    const data = await res.json();
    const posts = data.result || [];

    if (!posts.length) {
      if (status) status.innerHTML = `<p style="text-align:center;opacity:0.85;">No published blog posts yet. New articles from Sanity will appear here automatically.</p>`;
      return;
    }

    if (status) status.remove();
    grid.innerHTML = posts
      .map((post) => {
        const date = post.publishedAt
          ? new Date(post.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
          : "";
        const meta = [post.category, date].filter(Boolean).join(" • ");
        const img = post.imageUrl
          ? `<a href="blog-post.html/${encodeURIComponent(post.slug)}" class="project-card-media" style="display:block;border-radius:12px;overflow:hidden;"><img decoding="async" src="${escapeHtml(post.imageUrl)}?w=800&auto=format" alt="${escapeHtml(post.imageAlt || post.title)}" width="800" height="500" loading="lazy"></a>`
          : "";
        return `
          <article class="project-card">
            ${img}
            <div class="project-card-body">
              ${meta ? `<span class="eyebrow">${escapeHtml(meta)}</span>` : ""}
              <h3><a href="blog-post.html/${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h3>
              <p>${escapeHtml(post.excerpt || "")}</p>
              <div class="project-card-footer">
                <a class="btn-gold" href="blog-post.html/${encodeURIComponent(post.slug)}" style="border-radius:9999px;">Read Article</a>
              </div>
            </div>
          </article>`;
      })
      .join("");
  } catch (err) {
    if (status) status.innerHTML = `<p style="text-align:center;opacity:0.85;">Unable to load blog posts right now. Please try again shortly.</p>`;
  }
}

async function loadSinglePost() {
  const container = document.getElementById("sanity-post-content");
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const pathMatch = window.location.pathname.match(/\/blog-post\.html\/([^/]+)/);
  const slug = pathMatch ? decodeURIComponent(pathMatch[1]) : params.get("slug");
  if (!slug || SANITY_CONFIG.projectId === "YOUR_SANITY_PROJECT_ID") {
    container.innerHTML = `<p style="text-align:center;opacity:0.85;">Post not found. <a href="blog.html">Back to Blog</a></p>`;
    return;
  }

  const groq = `*[_type == "post" && slug.current == "${slug.replace(/"/g, "")}"][0]{
    title,
    author,
    category,
    publishedAt,
    excerpt,
    "imageUrl": mainImage.asset->url,
    "imageAlt": mainImage.alt,
    body[]{
      ...,
      _type == "image" => {
        ...,
        "asset": asset->{url}
      }
    },
    seo
  }`;

  try {
    const res = await fetch(`/api/blog?slug=${encodeURIComponent(slug)}`);
    const data = await res.json();
    const post = data.result;
    if (!post) {
      container.innerHTML = `<p style="text-align:center;opacity:0.85;">Article not found. <a href="blog.html">Back to Blog</a></p>`;
      return;
    }

    // Apply SEO fields from Sanity (with fallback to title/excerpt)
    const seoTitle = (post.seo && post.seo.metaTitle) || `${post.title} | Smart Villa Advisors Hyd`;
    const seoDesc = (post.seo && post.seo.metaDescription) || post.excerpt || "";
    const focusKw = (post.seo && post.seo.focusKeyword) || "";
    document.title = seoTitle;
    setMeta("description", seoDesc, false);
    if (focusKw) setMeta("keywords", focusKw, false);
    setMeta("og:title", seoTitle, true);
    setMeta("og:description", seoDesc, true);
    if (post.imageUrl) setMeta("og:image", post.imageUrl, true);

    // Inject dynamic BlogPosting JSON-LD schema for SEO / AIO / GEO
    const existingSchema = document.getElementById("sanity-blogposting-schema");
    if (existingSchema) existingSchema.remove();
    const schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.id = "sanity-blogposting-schema";
    schemaScript.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": post.title,
      "description": seoDesc,
      "image": post.imageUrl ? [post.imageUrl] : undefined,
      "datePublished": post.publishedAt || undefined,
      "author": {
        "@type": "Organization",
        "name": post.author || "Smart Villa Advisors Hyd"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Smart Villa Advisors Hyd",
        "url": "https://smartvillaadvisorshyd.vercel.app"
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": window.location.href
      },
      "keywords": focusKw || undefined
    });
    document.head.appendChild(schemaScript);

    const date = post.publishedAt
      ? new Date(post.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : "";
    const metaParts = [post.category, date, post.author].filter(Boolean).join(" • ");
    const heroImg = post.imageUrl
      ? `<img decoding="async" src="${escapeHtml(post.imageUrl)}?w=1200&auto=format" alt="${escapeHtml(post.imageAlt || post.title)}" style="width:100%;border-radius:12px;margin-bottom:2rem;">`
      : "";

    container.innerHTML = `
      <article style="max-width:780px;margin:0 auto;">
        ${metaParts ? `<span class="eyebrow">${escapeHtml(metaParts)}</span>` : ""}
        <h1 style="margin:0.5rem 0 1.5rem;">${escapeHtml(post.title)}</h1>
        ${heroImg}
        <div class="sanity-article-body" style="line-height:1.8;font-size:1.05rem;">
          ${renderPortableText(post.body)}
        </div>
        <div style="margin-top:3rem;">
          <a class="btn-gold" href="blog.html" style="border-radius:9999px;">← Back to All Articles</a>
        </div>
      </article>`;
  } catch (err) {
    container.innerHTML = `<p style="text-align:center;opacity:0.85;">Unable to load this article right now. <a href="blog.html">Back to Blog</a></p>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadBlogList();
  loadSinglePost();
});
