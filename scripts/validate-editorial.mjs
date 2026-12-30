import fs from "node:fs/promises";

const articles = JSON.parse(await fs.readFile("articles.json","utf8"));
const slugs = new Set();
for (const article of articles) {
  if (!article.slug || !article.title || !article.file || !Array.isArray(article.categories)) {
    throw new Error("Invalid article entry: every entry needs slug, title, file and categories.");
  }
  if (slugs.has(article.slug)) throw new Error("Duplicate slug: " + article.slug);
  slugs.add(article.slug);
  await fs.access("articles/" + article.file);
  if (article.status && !["draft","published","scheduled","archived"].includes(article.status)) {
    throw new Error("Unsupported status for " + article.slug + ": " + article.status);
  }
  if (article.status === "draft" && !article.seo?.description) {
    throw new Error("Draft is missing SEO description: " + article.slug);
  }
}
console.log(`Validated ${articles.length} article records.`);
