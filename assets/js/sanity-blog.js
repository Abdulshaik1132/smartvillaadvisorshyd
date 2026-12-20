// Sanity CMS Integration for Smart Villa Advisors Hyd Blog
// Replace projectId with your Sanity Project ID (from manage.sanity.io)
const SANITY_CONFIG = {
  projectId: "YOUR_SANITY_PROJECT_ID",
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
      if (block._type !== "block" || !Array.isArray(block.children)) return "";
      const text = block.children.map((child) => escapeHtml(child.text)).join("");
      if (block.style === "h2") return `<h2>${text}</h2>`;
      if (block.style === "h3") return `<h3>${text}</h3>`;
      if (block.style === "blockquote") return `<blockquote>${text}</blockquote>`;
      return `<p>${text}</p>`;
    })
    .join("\n");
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
    publishedAt,
    excerpt,
    "imageUrl": mainImage.asset->url,
    "author": author->name
  }`;

  try {
    const res = await fetch(sanityQueryUrl(groq));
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
        const img = post.imageUrl
          ? `<div class="project-card-media" style="border-radius:12px;overflow:hidden;"><img decoding="async" src="${escapeHtml(post.imageUrl)}?w=800&auto=format" alt="${escapeHtml(post.title)}" width="800" height="500" loading="lazy"></div>`
          : "";
        return `
          <article class="project-card">
            ${img}
            <div class="project-card-body">
              ${date ? `<span class="eyebrow">${escapeHtml(date)}</span>` : ""}
              <h3><a href="blog-post.html?slug=${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h3>
              <p>${escapeHtml(post.excerpt || "")}</p>
              <div class="project-card-footer">
                <a class="btn-gold" href="blog-post.html?slug=${encodeURIComponent(post.slug)}" style="border-radius:9999px;">Read Article</a>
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
  const slug = params.get("slug");
  if (!slug || SANITY_CONFIG.projectId === "YOUR_SANITY_PROJECT_ID") {
    container.innerHTML = `<p style="text-align:center;opacity:0.85;">Post not found. <a href="blog.html">Back to Blog</a></p>`;
    return;
  }

  const groq = `*[_type == "post" && slug.current == "${slug.replace(/"/g, "")}"][0]{
    title,
    publishedAt,
    "imageUrl": mainImage.asset->url,
    "author": author->name,
    body
  }`;

  try {
    const res = await fetch(sanityQueryUrl(groq));
    const data = await res.json();
    const post = data.result;
    if (!post) {
      container.innerHTML = `<p style="text-align:center;opacity:0.85;">Article not found. <a href="blog.html">Back to Blog</a></p>`;
      return;
    }

    document.title = `${post.title} | Smart Villa Advisors Hyd`;
    const date = post.publishedAt
      ? new Date(post.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
      : "";
    const heroImg = post.imageUrl
      ? `<img decoding="async" src="${escapeHtml(post.imageUrl)}?w=1200&auto=format" alt="${escapeHtml(post.title)}" style="width:100%;border-radius:12px;margin-bottom:2rem;">`
      : "";

    container.innerHTML = `
      <article style="max-width:780px;margin:0 auto;">
        ${date ? `<span class="eyebrow">${escapeHtml(date)}${post.author ? " • " + escapeHtml(post.author) : ""}</span>` : ""}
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
