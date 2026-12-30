import fs from "node:fs/promises";

const base = "https://blog-ngong.vercel.app";
const articles = JSON.parse(await fs.readFile("articles.json","utf8"));
const published = articles.filter((a)=>a.status !== "draft" && a.status !== "scheduled" && a.status !== "archived");
const escapeXml = (s)=>String(s??"").replace(/[<>&'"]/g,(c)=>({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[c]));
const urls = [`${base}/`,...published.map((a)=>`${base}/?article=${encodeURIComponent(a.slug)}`)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u)=>`  <url><loc>${escapeXml(u)}</loc></url>`).join("\n")}\n</urlset>\n`;
await fs.writeFile("sitemap.xml",sitemap,"utf8");
const items = published.slice(0,30).map((a)=>{ const parsed = new Date(a.date); const pubDate = Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString(); return `<item><title>${escapeXml(a.title)}</title><link>${base}/?article=${encodeURIComponent(a.slug)}</link><guid isPermaLink="true">${base}/?article=${encodeURIComponent(a.slug)}</guid><description>${escapeXml(a.summary)}</description><pubDate>${pubDate}</pubDate></item>`; }).join("\n");
const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Blog technique — Oi Nguetta</title><link>${base}</link><description>Cloud hybride, infrastructure IT, cybersécurité et automatisation.</description><language>fr</language>${items}</channel></rss>\n`;
await fs.writeFile("feed.xml",rss,"utf8");
await fs.writeFile("robots.txt",`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`,"utf8");
console.log(`SEO assets generated for ${published.length} published articles.`);
