# n8n-nodes-onyxcine-pdf

Official MIT **n8n community node** for [Onyxcine PDF API](https://onyxcine.com/pdf): generate print-ready invoices, receipts, AI markdown reports, proposals, certificates, HTML/URL PDFs, and `1200x630` Open Graph cards directly inside n8n Cloud or self-hosted n8n — **without bundling Puppeteer or running Gotenberg Docker containers**.

- **Live Playground & 50 Free Renders/mo (no card, code `FOUNDING15` for 15% off direct plans):** https://onyxcine.com/pdf
- **RapidAPI Hub (1-Click PayPal / Card Billing):** https://rapidapi.com/StudioOnyxcine/api/onyxcine-pdf-og-image-api
- **API Reference:** https://onyxcine.com/pdf/docs
- **Serverless Bundle & TCO Benchmark (CC-BY-4.0):** https://onyxcine.com/pdf/benchmark
- **Support:** support@onyxcine.com

## Why use this node?

| Feature | `n8n-nodes-onyxcine-pdf` | Self-Hosted Gotenberg / Puppeteer |
|---|---|---|
| n8n Cloud support | Yes (0 binary deps, pure `fetch`) | Requires external 4 GB Docker VPS |
| Built-in JSON templates | 6 commercial layouts (`invoice`, `receipt`, `ai-report`, `proposal`, `certificate`, `og-card`) | Bring your own HTML/CSS |
| Unused credit rollover | Yes (up to 2x on Starter/Growth) + non-expiring 5K Pack | N/A |
| Free tier | 50 renders/month via 15s Email OTP | Server ops required |

## Installation (n8n Community Nodes)

1. In n8n, go to **Settings → Community Nodes → Install a community node**.
2. Enter `n8n-nodes-onyxcine-pdf`, confirm the risk prompt, and click **Install**.
3. Create an **Onyxcine PDF API** credential using a free key from `https://onyxcine.com/pdf#api-keys`.

## Operations

- **Render Template PDF**: `invoice`, `receipt`, `ai-report`, `proposal`, `certificate` from structured JSON.
- **Render Markdown to PDF**: Styled A4/Letter PDF from LLM Markdown (with GFM tables, optional `title`, `brandName`, `accentColor`, `footerText`).
- **Render HTML to PDF**: Custom HTML/CSS to binary PDF.
- **Render URL to PDF**: Capture a public HTTPS web page as PDF.
- **Render 1200x630 OG Image**: Generate PNG or WebP Open Graph cards from `og-card`, custom HTML, or public URL.
- **List Templates**: Fetch all 6 template schemas and sample payloads.

## Related Open-Source Ecosystem

- **GitHub Action (CI/CD — Official Marketplace):** [`onyxcine-pdf-action`](https://github.com/marketplace/actions/onyxcine-pdf-og-image-generator) · [Repo](https://github.com/THANGHYPER/onyxcine-pdf-action)
- **MCP Server (`npx -y onyxcine-pdf-mcp`):** [`onyxcine-pdf-mcp`](https://github.com/THANGHYPER/onyxcine-pdf-mcp)
- **TypeScript / Edge SDK (`npm i onyxcine-pdf`):** [`onyxcine-pdf`](https://github.com/THANGHYPER/onyxcine-pdf)
- **6 Typed JSON Templates & Next.js Starter:** [`nextjs-invoice-pdf-templates`](https://github.com/THANGHYPER/nextjs-invoice-pdf-templates)

## License

MIT
