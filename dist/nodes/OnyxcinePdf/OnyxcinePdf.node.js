"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnyxcinePdf = void 0;
const DEFAULT_BASE_URL = "https://onyxcine.com";
const REQUEST_TIMEOUT_MS = 35_000;
function validateBaseUrl(raw) {
    const clean = String(raw || DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
    let parsed;
    try {
        parsed = new URL(clean);
    }
    catch {
        throw new Error("Invalid Onyxcine Base URL.");
    }
    const host = parsed.hostname.toLowerCase();
    const isLocalHttp = parsed.protocol === "http:" && (host === "localhost" || host === "127.0.0.1" || host === "[::1]");
    if (parsed.protocol !== "https:" && !isLocalHttp) {
        throw new Error("Onyxcine Base URL must use https:// (http is allowed only for localhost).");
    }
    return clean;
}
function isPrivateIpv4(host) {
    const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m)
        return false;
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0)
        return true;
    if (a === 169 && b === 254)
        return true;
    if (a === 172 && b >= 16 && b <= 31)
        return true;
    if (a === 192 && b === 168)
        return true;
    if (a === 100 && b >= 64 && b <= 127)
        return true;
    return false;
}
function validateTargetUrl(raw) {
    const clean = String(raw || "").trim();
    let parsed;
    try {
        parsed = new URL(clean);
    }
    catch {
        throw new Error("Target URL is not a valid URL.");
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error("Target URL must start with https:// or http://.");
    }
    if (parsed.username || parsed.password) {
        throw new Error("Target URL must not contain embedded credentials.");
    }
    if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
        throw new Error("Target URL uses a disallowed port.");
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (host === "localhost" ||
        host.endsWith(".localhost") ||
        host.endsWith(".local") ||
        host.endsWith(".internal") ||
        host.endsWith(".onion") ||
        host.endsWith(".arpa") ||
        isPrivateIpv4(host) ||
        host === "::1" ||
        host.startsWith("fc") ||
        host.startsWith("fd") ||
        host.startsWith("fe80") ||
        host.startsWith("::ffff:")) {
        throw new Error("Target URL points to a blocked local or private host.");
    }
    return parsed.toString();
}
function parseTemplateData(raw) {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        return raw;
    }
    if (typeof raw === "string") {
        const trimmed = raw.trim() || "{}";
        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        }
        catch {
            throw new Error("Template Data JSON is not valid JSON.");
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("Template Data JSON must parse to a JSON object.");
        }
        return parsed;
    }
    throw new Error("Template Data must be a JSON object.");
}
function sanitizeFileName(raw, fallback, ext) {
    const base = String(raw || fallback)
        .trim()
        .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
        .replace(/\s+/g, "-");
    const clean = base || fallback;
    return clean.toLowerCase().endsWith(`.${ext}`) ? clean : `${clean}.${ext}`;
}
function redactKey(message, apiKey) {
    if (!apiKey)
        return message;
    return message.split(apiKey).join("[REDACTED]");
}
async function fetchWithBusyRetry(url, init) {
    let res = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (res.status === 503) {
        const retrySec = Number(res.headers.get("Retry-After") || "5");
        const waitMs = Math.min(12_000, Math.max(2_000, (Number.isFinite(retrySec) ? retrySec : 5) * 1000));
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        res = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    }
    return res;
}
class OnyxcinePdf {
    description = {
        displayName: "Onyxcine PDF",
        name: "onyxcinePdf",
        icon: "file:onyxcine.svg",
        group: ["transform"],
        version: 1,
        subtitle: "={{$parameter['operation']}}",
        description: "Generate print-ready PDFs and 1200x630 Open Graph cards via Onyxcine PDF API (no Docker/Puppeteer).",
        defaults: {
            name: "Onyxcine PDF",
        },
        inputs: ["main"],
        outputs: ["main"],
        credentials: [
            {
                name: "onyxcinePdfApi",
                required: true,
            },
        ],
        properties: [
            {
                displayName: "Operation",
                name: "operation",
                type: "options",
                noDataExpression: true,
                default: "renderTemplate",
                options: [
                    {
                        name: "Render Template PDF",
                        value: "renderTemplate",
                        description: "Render invoice, receipt, AI report, proposal, or certificate from JSON",
                    },
                    {
                        name: "Render Markdown to PDF",
                        value: "renderMarkdown",
                        description: "Convert LLM or structured Markdown into a styled PDF",
                    },
                    {
                        name: "Render HTML to PDF",
                        value: "renderHtml",
                        description: "Convert HTML/CSS into a PDF document",
                    },
                    {
                        name: "Render URL to PDF",
                        value: "renderUrl",
                        description: "Print a public web page URL to PDF",
                    },
                    {
                        name: "Render 1200x630 OG Image",
                        value: "renderOgImage",
                        description: "Generate a PNG or WebP Open Graph social card",
                    },
                    {
                        name: "List Templates",
                        value: "listTemplates",
                        description: "Fetch available Onyxcine PDF & OG templates with sample payloads",
                    },
                ],
            },
            {
                displayName: "Template",
                name: "template",
                type: "options",
                default: "invoice",
                displayOptions: { show: { operation: ["renderTemplate"] } },
                options: [
                    { name: "Invoice", value: "invoice" },
                    { name: "Receipt", value: "receipt" },
                    { name: "AI Report", value: "ai-report" },
                    { name: "Proposal", value: "proposal" },
                    { name: "Certificate", value: "certificate" },
                ],
            },
            {
                displayName: "OG Source",
                name: "ogSource",
                type: "options",
                default: "og-card",
                displayOptions: { show: { operation: ["renderOgImage"] } },
                options: [
                    { name: "Built-in OG Card Template", value: "og-card" },
                    { name: "Custom HTML", value: "html" },
                    { name: "Public URL", value: "url" },
                ],
            },
            {
                displayName: "Template Data (JSON)",
                name: "dataJson",
                type: "json",
                default: '{\n  "brandName": "Northstar Creative LLC",\n  "invoiceNumber": "INV-2026-001",\n  "currency": "$",\n  "items": [{ "description": "Monthly Retainer", "qty": 1, "unitPrice": 250 }]\n}',
                displayOptions: { show: { operation: ["renderTemplate"] } },
            },
            {
                displayName: "OG Card Data (JSON)",
                name: "ogDataJson",
                type: "json",
                default: '{\n  "brandName": "Onyxcine",\n  "title": "Serverless PDF API",\n  "subtitle": "Zero Docker containers"\n}',
                displayOptions: { show: { operation: ["renderOgImage"], ogSource: ["og-card"] } },
            },
            {
                displayName: "Markdown",
                name: "markdown",
                type: "string",
                typeOptions: { rows: 6 },
                default: "",
                required: true,
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "Title",
                name: "title",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "Subtitle",
                name: "subtitle",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "Brand Name",
                name: "brandName",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "Accent Color",
                name: "accentColor",
                type: "string",
                default: "",
                placeholder: "#1D4ED8",
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "Footer Text",
                name: "footerText",
                type: "string",
                default: "",
                displayOptions: { show: { operation: ["renderMarkdown"] } },
            },
            {
                displayName: "HTML",
                name: "html",
                type: "string",
                typeOptions: { rows: 6 },
                default: "<h1>Hello PDF</h1>",
                required: true,
                displayOptions: { show: { operation: ["renderHtml"] } },
            },
            {
                displayName: "OG HTML",
                name: "ogHtml",
                type: "string",
                typeOptions: { rows: 6 },
                default: "",
                displayOptions: { show: { operation: ["renderOgImage"], ogSource: ["html"] } },
            },
            {
                displayName: "URL",
                name: "url",
                type: "string",
                default: "",
                placeholder: "https://example.com",
                required: true,
                displayOptions: { show: { operation: ["renderUrl"] } },
            },
            {
                displayName: "OG URL",
                name: "ogUrl",
                type: "string",
                default: "",
                placeholder: "https://example.com",
                displayOptions: { show: { operation: ["renderOgImage"], ogSource: ["url"] } },
            },
            {
                displayName: "Page Format",
                name: "format",
                type: "options",
                default: "a4",
                displayOptions: { show: { operation: ["renderTemplate", "renderMarkdown", "renderHtml", "renderUrl"] } },
                options: [
                    { name: "A4", value: "a4" },
                    { name: "US Letter", value: "letter" },
                ],
            },
            {
                displayName: "Landscape",
                name: "landscape",
                type: "boolean",
                default: false,
                displayOptions: { show: { operation: ["renderTemplate", "renderMarkdown", "renderHtml", "renderUrl"] } },
            },
            {
                displayName: "Image Format",
                name: "imageType",
                type: "options",
                default: "png",
                displayOptions: { show: { operation: ["renderOgImage"] } },
                options: [
                    { name: "PNG", value: "png" },
                    { name: "WebP", value: "webp" },
                ],
            },
            {
                displayName: "Output Binary Field",
                name: "binaryPropertyName",
                type: "string",
                default: "data",
                displayOptions: { hide: { operation: ["listTemplates"] } },
            },
            {
                displayName: "Output File Name",
                name: "fileName",
                type: "string",
                default: "",
                placeholder: "invoice-2026.pdf",
                displayOptions: { hide: { operation: ["listTemplates"] } },
            },
        ],
    };
    async execute() {
        const items = this.getInputData();
        const creds = await this.getCredentials("onyxcinePdfApi");
        const apiKey = String(creds.apiKey || "").trim();
        const baseUrl = validateBaseUrl(String(creds.baseUrl || DEFAULT_BASE_URL));
        const returnData = [];
        for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
            const operation = this.getNodeParameter("operation", itemIndex);
            try {
                if (operation === "listTemplates") {
                    const res = await fetchWithBusyRetry(`${baseUrl}/api/v1/pdf/templates`, { method: "GET" });
                    if (!res.ok) {
                        const errText = await res.text().catch(() => `HTTP ${res.status}`);
                        throw new Error(`Onyxcine PDF templates error (${res.status}): ${errText}`);
                    }
                    const payload = (await res.json());
                    returnData.push({ json: payload, pairedItem: { item: itemIndex } });
                    continue;
                }
                if (!apiKey) {
                    throw new Error("Missing Onyxcine PDF API key. Get 50 free renders/month at https://onyxcine.com/pdf#api-keys.");
                }
                let endpoint = "/api/v1/pdf";
                let requestBody = {};
                let defaultName = "onyxcine-document";
                let ext = "pdf";
                if (operation === "renderTemplate") {
                    const template = String(this.getNodeParameter("template", itemIndex) || "invoice");
                    const data = parseTemplateData(this.getNodeParameter("dataJson", itemIndex));
                    const format = String(this.getNodeParameter("format", itemIndex, "a4"));
                    const landscape = Boolean(this.getNodeParameter("landscape", itemIndex, false));
                    requestBody = { template, data, options: { format, landscape } };
                    defaultName = template;
                }
                else if (operation === "renderMarkdown") {
                    const markdown = String(this.getNodeParameter("markdown", itemIndex) || "");
                    if (!markdown.trim())
                        throw new Error("Field 'markdown' cannot be empty.");
                    const format = String(this.getNodeParameter("format", itemIndex, "a4"));
                    const landscape = Boolean(this.getNodeParameter("landscape", itemIndex, false));
                    requestBody = {
                        markdown,
                        options: { format, landscape },
                    };
                    for (const key of ["title", "subtitle", "brandName", "accentColor", "footerText"]) {
                        const val = String(this.getNodeParameter(key, itemIndex, "") || "").trim();
                        if (val)
                            requestBody[key] = val;
                    }
                    defaultName = "markdown-document";
                }
                else if (operation === "renderHtml") {
                    const html = String(this.getNodeParameter("html", itemIndex) || "");
                    if (!html.trim())
                        throw new Error("Field 'html' cannot be empty.");
                    const format = String(this.getNodeParameter("format", itemIndex, "a4"));
                    const landscape = Boolean(this.getNodeParameter("landscape", itemIndex, false));
                    requestBody = { html, options: { format, landscape } };
                    defaultName = "html-document";
                }
                else if (operation === "renderUrl") {
                    const rawUrl = String(this.getNodeParameter("url", itemIndex) || "");
                    const safeUrl = validateTargetUrl(rawUrl);
                    const format = String(this.getNodeParameter("format", itemIndex, "a4"));
                    const landscape = Boolean(this.getNodeParameter("landscape", itemIndex, false));
                    requestBody = { url: safeUrl, options: { format, landscape } };
                    defaultName = "webpage";
                }
                else if (operation === "renderOgImage") {
                    endpoint = "/api/v1/screenshot";
                    const ogSource = String(this.getNodeParameter("ogSource", itemIndex, "og-card"));
                    const imageType = String(this.getNodeParameter("imageType", itemIndex, "png")) === "webp" ? "webp" : "png";
                    ext = imageType;
                    defaultName = "og-card";
                    if (ogSource === "og-card") {
                        const data = parseTemplateData(this.getNodeParameter("ogDataJson", itemIndex));
                        requestBody = { template: "og-card", data, options: { type: imageType } };
                    }
                    else if (ogSource === "html") {
                        const html = String(this.getNodeParameter("ogHtml", itemIndex) || "");
                        if (!html.trim())
                            throw new Error("Field 'ogHtml' cannot be empty.");
                        requestBody = { html, options: { type: imageType } };
                    }
                    else {
                        const safeUrl = validateTargetUrl(String(this.getNodeParameter("ogUrl", itemIndex) || ""));
                        requestBody = { url: safeUrl, options: { type: imageType } };
                    }
                }
                else {
                    throw new Error(`Unsupported operation: ${String(operation)}`);
                }
                const res = await fetchWithBusyRetry(`${baseUrl}${endpoint}`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(requestBody),
                });
                if (!res.ok) {
                    const errText = await res.text().catch(() => `HTTP ${res.status}`);
                    throw new Error(`Onyxcine PDF API error (${res.status}): ${redactKey(errText, apiKey)}`);
                }
                const arrayBuf = await res.arrayBuffer();
                const globalBuf = globalThis.Buffer;
                const bytes = globalBuf ? globalBuf.from(arrayBuf) : new Uint8Array(arrayBuf);
                const contentType = res.headers.get("Content-Type") || (ext === "pdf" ? "application/pdf" : `image/${ext}`);
                const binaryPropertyName = String(this.getNodeParameter("binaryPropertyName", itemIndex, "data") || "data").trim() || "data";
                const fileName = sanitizeFileName(this.getNodeParameter("fileName", itemIndex, ""), defaultName, ext);
                const binaryData = await this.helpers.prepareBinaryData(bytes, fileName, contentType);
                returnData.push({
                    json: {
                        ok: true,
                        operation,
                        fileName,
                        contentType,
                        bytes: bytes.byteLength,
                        renderMs: Number(res.headers.get("X-Onyxcine-Render-Ms") || "0") || undefined,
                        queueWaitMs: Number(res.headers.get("X-Onyxcine-Queue-Wait-Ms") || "0") || undefined,
                        creditsRemaining: res.headers.get("X-Onyxcine-Credits-Remaining") || undefined,
                    },
                    binary: {
                        [binaryPropertyName]: binaryData,
                    },
                    pairedItem: { item: itemIndex },
                });
            }
            catch (err) {
                const safeMessage = redactKey(err instanceof Error ? err.message : String(err), apiKey);
                if (this.continueOnFail()) {
                    returnData.push({
                        json: { ok: false, operation, error: safeMessage },
                        pairedItem: { item: itemIndex },
                    });
                    continue;
                }
                throw new Error(safeMessage);
            }
        }
        return [returnData];
    }
}
exports.OnyxcinePdf = OnyxcinePdf;
