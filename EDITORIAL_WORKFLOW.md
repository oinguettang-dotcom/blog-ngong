# Editorial workflow — Oi Nguetta

## Objective
Create a repeatable editorial pipeline for the blog, portfolio and LinkedIn. The scheduled job creates **reviewable drafts**; it does not publish externally without human approval.

## Flow
1. GitHub Actions runs Monday, Wednesday and Friday at 08:00 Africa/Abidjan (UTC).
2. The generator asks the OpenAI API for one researched technical article package: Markdown article, SEO metadata, LinkedIn summary and a visual brief.
3. It validates the required fields and creates an article with `status: draft`.
4. A pull request is opened with the article, LinkedIn copy and metadata.
5. Review the technical claims and source URLs. Change `status` to `published` only after approval, then merge.
6. The blog lists published articles; the portfolio reads the same `articles.json`.

## Required GitHub repository settings
Add the following Actions repository secret:
- `OPENAI_API_KEY`: API key with access to the Responses API.

Optional variables:
- `OPENAI_MODEL`: model name available to your API account (default configured in workflow).
- `EDITORIAL_LANGUAGE`: `fr` or `en` (default `fr`).
- `EDITORIAL_TOPICS`: comma-separated themes (default is in the generator).

The workflow needs Actions write permissions to create a pull request. It does not need or request LinkedIn credentials.

## Visuals
The generator creates a detailed visual brief and an image prompt file. Image generation can be added through the Images API once the image model and budget are approved. The initial workflow deliberately does not create a visual with unverified technical claims embedded in it. Add approved images under `assets/articles/<slug>.png` and reference them in the Markdown article.

## LinkedIn
Each draft includes a ready-to-review LinkedIn post at `editorial/linkedin/<slug>.md`. Automatic LinkedIn publishing is intentionally disabled. It requires a LinkedIn developer application, the correct organization/member publishing permissions, OAuth authorization and a token stored as a GitHub secret. Review and approve this integration before enabling any external post.

## Editorial safety gates
- Never invent product versions, CVEs, deadlines, service changes, certifications or personal project results.
- Use official vendor documentation for product behavior and security advisories.
- Include source URLs in the article. Mark community commentary as community commentary.
- If source evidence is insufficient, label the item as an evergreen technical guide rather than presenting it as breaking news.
- A human must verify sources, commands, security recommendations and visual claims before changing status to `published`.

## Manual run
GitHub → Actions → Editorial draft generator → Run workflow. The workflow can also be run with a topic override.
