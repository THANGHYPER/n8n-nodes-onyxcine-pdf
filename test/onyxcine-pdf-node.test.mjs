import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function createMockContext({ items = [{ json: {} }], params = {}, creds = {}, continueOnFail = false }) {
  return {
    getInputData() {
      return items;
    },
    getNodeParameter(name, itemIndex, fallbackValue) {
      const row = Array.isArray(params) ? params[itemIndex] || {} : params;
      return name in row ? row[name] : fallbackValue;
    },
    async getCredentials() {
      return creds;
    },
    continueOnFail() {
      return continueOnFail;
    },
    getNode() {
      return { name: "Onyxcine PDF", type: "n8n-nodes-onyxcine-pdf.onyxcinePdf" };
    },
    helpers: {
      async prepareBinaryData(binaryData, fileName, mimeType) {
        return {
          data: Buffer.from(binaryData).toString("base64"),
          fileName,
          mimeType,
        };
      },
    },
  };
}

test("package.json matches n8n community node rules and compiled dist/ files exist", () => {
  const pkg = JSON.parse(readFileSync(path.join(pkgRoot, "package.json"), "utf8"));
  assert.ok(pkg.name.startsWith("n8n-nodes-"));
  assert.ok(pkg.keywords.includes("n8n-community-node-package"));
  assert.deepEqual(pkg.dependencies, {});
  assert.equal(pkg.n8n.n8nNodesApiVersion, 1);
  for (const rel of [...pkg.n8n.credentials, ...pkg.n8n.nodes]) {
    assert.ok(existsSync(path.join(pkgRoot, rel)), `Missing compiled file: ${rel}`);
  }
  assert.ok(existsSync(path.join(pkgRoot, "dist/nodes/OnyxcinePdf/onyxcine.svg")));
  assert.ok(existsSync(path.join(pkgRoot, "dist/nodes/OnyxcinePdf/OnyxcinePdf.node.json")));
});

test("OnyxcinePdf node executes all 6 operations cleanly, retries 503 once, and enforces URL/secret safety", async () => {
  const requests = [];
  let failOnceWith503 = true;

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const rawBody = Buffer.concat(chunks).toString("utf8");
      requests.push({
        method: req.method,
        url: req.url,
        auth: req.headers.authorization || "",
        body: rawBody ? JSON.parse(rawBody) : null,
      });

      if (req.url === "/api/v1/pdf/templates" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, count: 6, templates: [{ id: "invoice" }] }));
        return;
      }

      if (failOnceWith503 && req.url === "/api/v1/pdf") {
        failOnceWith503 = false;
        res.writeHead(503, { "Content-Type": "application/json", "Retry-After": "1" });
        res.end(JSON.stringify({ ok: false, error: "queue_busy" }));
        return;
      }

      if (req.url === "/api/v1/pdf" && req.method === "POST") {
        const body = JSON.parse(rawBody);
        if (body.html === "FAIL_WITH_SECRET") {
          res.writeHead(401, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "invalid_api_key", echo: "oxpdf_live_secret_123" }));
          return;
        }
        res.writeHead(200, {
          "Content-Type": "application/pdf",
          "X-Onyxcine-Credits-Remaining": "49",
          "X-Onyxcine-Render-Ms": "312",
          "X-Onyxcine-Queue-Wait-Ms": "0",
        });
        res.end(Buffer.from("%PDF-1.4\n%Mock\n"));
        return;
      }

      if (req.url === "/api/v1/screenshot" && req.method === "POST") {
        res.writeHead(200, {
          "Content-Type": "image/webp",
          "X-Onyxcine-Credits-Remaining": "48",
          "X-Onyxcine-Render-Ms": "410",
        });
        res.end(Buffer.from("RIFFmockWEBP"));
        return;
      }

      res.writeHead(404);
      res.end("Not found");
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const { OnyxcinePdf } = require(path.join(pkgRoot, "dist/nodes/OnyxcinePdf/OnyxcinePdf.node.js"));
    const { OnyxcinePdfApi } = require(path.join(pkgRoot, "dist/credentials/OnyxcinePdfApi.credentials.js"));
    const cred = new OnyxcinePdfApi();
    assert.equal(cred.name, "onyxcinePdfApi");

    const node = new OnyxcinePdf();
    const creds = { apiKey: "oxpdf_live_secret_123", baseUrl };

    // 1. renderTemplate (also verifies automatic 503 retry -> attempt 2 succeeds)
    const [tplOut] = await node.execute.call(
      createMockContext({
        creds,
        params: {
          operation: "renderTemplate",
          template: "invoice",
          dataJson: '{"invoiceNumber":"INV-42"}',
          format: "letter",
          landscape: true,
          binaryPropertyName: "invoicePdf",
          fileName: "inv-42",
        },
      }),
    );
    assert.equal(tplOut[0].json.ok, true);
    assert.equal(tplOut[0].json.fileName, "inv-42.pdf");
    assert.equal(tplOut[0].json.creditsRemaining, "49");
    assert.equal(tplOut[0].binary.invoicePdf.mimeType, "application/pdf");

    // 2. renderMarkdown
    const [mdOut] = await node.execute.call(
      createMockContext({
        creds,
        params: {
          operation: "renderMarkdown",
          markdown: "# Q4 Report\n\n| Item | Total |\n|---|---|\n| Margin | $420 |",
          title: "Q4",
          brandName: "Onyxcine",
          format: "a4",
        },
      }),
    );
    assert.equal(mdOut[0].json.fileName, "markdown-document.pdf");

    // 3. renderHtml
    const [htmlOut] = await node.execute.call(
      createMockContext({
        creds,
        params: { operation: "renderHtml", html: "<h1>Hi</h1>", format: "a4" },
      }),
    );
    assert.equal(htmlOut[0].json.operation, "renderHtml");

    // 4. renderUrl
    const [urlOut] = await node.execute.call(
      createMockContext({
        creds,
        params: { operation: "renderUrl", url: "https://example.com/pricing", format: "a4" },
      }),
    );
    assert.equal(urlOut[0].json.operation, "renderUrl");

    // 5. renderOgImage (webp)
    const [ogOut] = await node.execute.call(
      createMockContext({
        creds,
        params: {
          operation: "renderOgImage",
          ogSource: "og-card",
          ogDataJson: '{"title":"Zero Docker PDF"}',
          imageType: "webp",
          fileName: "card.webp",
        },
      }),
    );
    assert.equal(ogOut[0].binary.data.mimeType, "image/webp");
    assert.equal(ogOut[0].json.fileName, "card.webp");

    // 6. listTemplates
    const [listOut] = await node.execute.call(
      createMockContext({ creds, params: { operation: "listTemplates" } }),
    );
    assert.equal(listOut[0].json.count, 6);

    // 7. Security guards: remote non-HTTPS baseUrl rejected
    await assert.rejects(
      node.execute.call(
        createMockContext({
          creds: { apiKey: "oxpdf_live_secret_123", baseUrl: "http://evil.example" },
          params: { operation: "listTemplates" },
        }),
      ),
      /must use https:\/\//i,
    );

    // 8. Security guards: private IP & IMDS blocked in renderUrl
    await assert.rejects(
      node.execute.call(
        createMockContext({
          creds,
          params: { operation: "renderUrl", url: "http://169.254.169.254/latest/meta-data/" },
        }),
      ),
      /blocked local or private host/i,
    );

    // 9. continueOnFail redacts API key from upstream error messages
    const [errOut] = await node.execute.call(
      createMockContext({
        creds,
        continueOnFail: true,
        params: { operation: "renderHtml", html: "FAIL_WITH_SECRET" },
      }),
    );
    assert.equal(errOut[0].json.ok, false);
    assert.ok(String(errOut[0].json.error).includes("[REDACTED]"));
    assert.ok(!String(errOut[0].json.error).includes("oxpdf_live_secret_123"));

    assert.ok(requests.some((r) => r.auth === "Bearer oxpdf_live_secret_123"));
  } finally {
    server.close();
  }
});
