const SANITY_PROJECT_ID = "unz1zgnm";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

module.exports = async (req, res) => {
  const { slug } = req.query || {};
  const groq = slug
    ? `*[_type == "post" && slug.current == "${String(slug).replace(/"/g, "")}"][0]{
        title,
        author,
        category,
        publishedAt,
        excerpt,
        "imageUrl": mainImage.asset->url,
        "imageAlt": mainImage.alt,
        body[]{ ..., _type == "image" => { ..., "asset": asset->{url} } },
        seo
      }`
    : `*[_type == "post" && defined(slug.current)] | order(publishedAt desc){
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
    const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;
    const response = await fetch(url);
    const data = await response.json();
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch from Sanity", result: slug ? null : [] });
  }
};
