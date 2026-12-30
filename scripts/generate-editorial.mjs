import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const indexPath = path.join(root, "articles.json");
const topicsPath = path.join(root, "editorial/topics.json");
const language = process.env.EDITORIAL_LANGUAGE || "fr";
const topicOverride = process.env.EDITORIAL_TOPIC?.trim();
const model = process.env.OPENAI_MODEL;
const imageModel = process.env.OPENAI_IMAGE_MODEL;
const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) throw new Error("Missing OPENAI_API_KEY secret.");
if (!model) throw new Error("Set the OPENAI_MODEL repository variable to a model enabled for your API account.");

const topicsConfig = JSON.parse(await fs.readFile(topicsPath, "utf8"));
const topics = topicsConfig.themes;
const topic = topicOverride || topics[new Date().getUTCDay() % topics.length];
const existing = JSON.parse(await fs.readFile(indexPath, "utf8"));
const recent = existing.slice(0, 12).map((item) => item.title).join("\n- ");

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["title","slug","summary","categories","description","keywords","article_markdown","linkedin_post","visual_brief","sources","language"],
  properties: {
    title:{type:"string"},
    slug:{type:"string"},
    summary:{type:"string"},
    categories:{type:"array",items:{type:"string"},minItems:1,maxItems:4},
    description:{type:"string"},
    keywords:{type:"array",items:{type:"string"},minItems:3,maxItems:10},
    article_markdown:{type:"string"},
    linkedin_post:{type:"string"},
    visual_brief:{type:"string"},
    sources:{type:"array",items:{type:"object",additionalProperties:false,required:["title","url","type"],properties:{title:{type:"string"},url:{type:"string"},type:{type:"string"}}},minItems:2},
    language:{type:"string"}
  }
};

const instructions = `You are the editorial researcher and technical writer for Oi Nguetta, IT Infrastructure & Cloud Architect (10+ years). Create one technically rigorous, useful article package in ${language}. Topic: ${topic}.
Avoid topics close to these recent titles: ${recent}.
Research rules: use only sources you can confidently identify; prefer official Microsoft Learn, Microsoft Security Response Center, Fortinet PSIRT, CISA, NIST, vendor documentation and standards bodies. Do not invent URLs, release dates, CVEs, product versions, deadlines, quotations, benchmarks or personal experiences. If you cannot establish a current fact, write an evergreen guide and state the scope. Separate verified facts from recommendations. Never claim that the author performed a project unless supplied in the prompt.
Article: 900–1500 words, clear H1/H2/H3, executive summary, prerequisites, implementation steps, validation, risks/rollback, conclusion and source list with URLs. Commands must be safe, explained and include prerequisites. No destructive command without a warning and rollback.
LinkedIn: concise, useful professional post, strong opening, 3–5 hashtags, invite discussion, link placeholder [ARTICLE_URL]. No unsupported claim.
Visual brief: create a clean 16:9 editorial infographic brief in NGONG palette (burgundy #6B162C, gold #B38B22, white, charcoal); no tiny text; no fabricated metrics or claims.
SEO: concise title and meta description, relevant keywords, human-readable slug.
Return only schema-conforming JSON.`;

const response = await fetch("https://api.openai.com/v1/responses", {
  method:"POST",
  headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json"},
  body:JSON.stringify({
    model,
    instructions,
    input:"Prepare the article package now. Return structured JSON only.",
    text:{format:{type:"json_schema",name:"editorial_package",strict:true,schema}}
  })
});
if (!response.ok) throw new Error(`OpenAI API error ${response.status}: ${(await response.text()).slice(0,1200)}`);
const payload = await response.json();
const outputText = payload.output?.flatMap((item)=>item.content||[]).find((part)=>part.type==="output_text")?.text;
if (!outputText) throw new Error("No structured output returned by the model.");
const draft = JSON.parse(outputText);

const slug = String(draft.slug).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70);
if (!slug || existing.some((item)=>item.slug===slug)) throw new Error(`Invalid or duplicate article slug: ${slug}`);
if (!Array.isArray(draft.sources) || draft.sources.length < 2) throw new Error("At least two source references are required.");
for (const source of draft.sources) {
  const url = new URL(source.url);
  if (!["https:","http:"].includes(url.protocol)) throw new Error(`Invalid source URL: ${source.url}`);
}

const date = new Date().toISOString().slice(0,10);
const articleFile = `${slug}.md`;
const articleDir = path.join(root,"articles");
const linkedinDir = path.join(root,"editorial/linkedin");
const historyDir = path.join(root,"editorial/history");
await fs.mkdir(articleDir,{recursive:true});
await fs.mkdir(linkedinDir,{recursive:true});
await fs.mkdir(historyDir,{recursive:true});
await fs.mkdir(path.join(root,"assets/articles"),{recursive:true});

const sourceBlock = draft.sources.map((s)=>`- [${s.title}](${s.url}) — ${s.type}`).join("\n");
const article = `<!-- Editorial status: draft. Verify all technical claims and sources before publishing. -->\n\n${draft.article_markdown.trim()}\n\n## Références\n\n${sourceBlock}\n`;
await fs.writeFile(path.join(articleDir,articleFile),article,"utf8");
let visualPath = null;
if (imageModel) {
  const imagePrompt = `Create a professional 16:9 editorial infographic for an IT Infrastructure & Cloud Architect. Palette: burgundy #6B162C, gold #B38B22, white and charcoal. Topic: ${draft.title}. Art direction: ${draft.visual_brief}. Keep text minimal and legible. Do not invent metrics, dates, versions, CVEs or claims. No logos or watermarks.`;
  const imageResponse = await fetch("https://api.openai.com/v1/images/generations", {
    method:"POST",
    headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json"},
    body:JSON.stringify({model:imageModel,prompt:imagePrompt,size:"1536x1024",n:1})
  });
  if (!imageResponse.ok) throw new Error(`Image API error ${imageResponse.status}: ${(await imageResponse.text()).slice(0,800)}`);
  const imagePayload = await imageResponse.json();
  const imageBase64 = imagePayload.data?.[0]?.b64_json;
  if (!imageBase64) throw new Error("Image API did not return a base64 image.");
  visualPath = `assets/articles/${slug}.png`;
  await fs.writeFile(path.join(root,visualPath),Buffer.from(imageBase64,"base64"));
}
await fs.writeFile(path.join(linkedinDir,`${slug}.md`),`# LinkedIn — ${draft.title}\n\n${draft.linkedin_post.trim()}\n\n---\n\nArticle : [ARTICLE_URL]\n\n## Visual brief\n\n${draft.visual_brief.trim()}\n\n${visualPath ? `Visuel généré : ../../${visualPath}` : "Visuel non généré : configurez OPENAI_IMAGE_MODEL pour activer la génération automatique."}\n`,"utf8");

const entry = {
  slug,title:draft.title,date,categories:draft.categories,summary:draft.summary,
  file:articleFile,status:"draft",language:draft.language,
  seo:{description:draft.description,keywords:draft.keywords},
  visual_brief:draft.visual_brief,
  image:visualPath,
  sources:draft.sources
};
const updated = [entry,...existing.filter((item)=>item.slug!==slug)];
await fs.writeFile(indexPath,JSON.stringify(updated,null,2)+"\n","utf8");
const history = {created_at:new Date().toISOString(),slug,title:draft.title,topic,language,status:"draft",sources:draft.sources};
await fs.writeFile(path.join(historyDir,`${date}-${slug}.json`),JSON.stringify(history,null,2)+"\n","utf8");
console.log(JSON.stringify({slug,title:draft.title,articleFile,language,status:"draft"}));
