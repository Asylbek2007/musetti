import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const screenshotsDir = path.resolve('screenshots');
const resultsPath = path.join(screenshotsDir, 'api-results.json');
const reportPath = path.join(screenshotsDir, 'api-report.html');

const data = JSON.parse(await readFile(resultsPath, 'utf8'));

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatJson(value) {
  return JSON.stringify(value, null, 2);
}

function sanitizeFilename(value) {
  return value
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 50);
}

const screensHtml = data.results
  .map((item, index) => {
    const title = `${String(index + 1).padStart(2, '0')}. ${item.request.method} ${item.request.path}`;
    const badgeColor = item.response.status >= 400 ? '#b91c1c' : '#047857';
    return `
      <section class="screen" id="screen-${index + 1}" data-filename="${String(index + 1).padStart(2, '0')}-${sanitizeFilename(item.request.method + '-' + item.request.path)}">
        <div class="screen-header">
          <h2>${escapeHtml(title)}</h2>
          <span class="status" style="background:${badgeColor}">${escapeHtml(`${item.response.status} ${item.response.statusText}`)}</span>
        </div>
        <div class="grid">
          <div class="panel">
            <h3>Request</h3>
            <pre>${escapeHtml(formatJson(item.request))}</pre>
          </div>
          <div class="panel">
            <h3>Response</h3>
            <pre>${escapeHtml(formatJson(item.response))}</pre>
          </div>
        </div>
      </section>
    `;
  })
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Task Manager API Detailed Screens</title>
  <style>
    :root {
      --bg: #0b1220;
      --card: #111827;
      --border: #2b374b;
      --text: #e5e7eb;
      --muted: #9ca3af;
      --accent: #0ea5e9;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      background: radial-gradient(circle at 20% 20%, #1e293b 0%, #0b1220 45%, #060b16 100%);
      color: var(--text);
    }
    .container { max-width: 1500px; margin: 0 auto; }
    .hero {
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px 24px;
      margin-bottom: 20px;
      backdrop-filter: blur(6px);
    }
    .hero h1 { margin: 0 0 8px; font-size: 28px; color: #e2e8f0; }
    .hero p { margin: 0; color: var(--muted); font-size: 15px; }
    .screen {
      background: rgba(17, 24, 39, 0.9);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 18px;
      margin-bottom: 18px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25);
    }
    .screen-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 12px;
    }
    .screen-header h2 {
      margin: 0;
      font-size: 18px;
      color: #f8fafc;
      overflow-wrap: anywhere;
    }
    .status {
      color: #fff;
      border-radius: 999px;
      font-weight: 700;
      font-size: 12px;
      padding: 6px 10px;
      white-space: nowrap;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .panel {
      background: #0b1324;
      border: 1px solid #253347;
      border-radius: 10px;
      overflow: hidden;
    }
    .panel h3 {
      margin: 0;
      padding: 10px 12px;
      font-size: 13px;
      letter-spacing: 0.03em;
      color: #bae6fd;
      background: #0d1b31;
      border-bottom: 1px solid #253347;
      text-transform: uppercase;
    }
    pre {
      margin: 0;
      padding: 12px;
      font-size: 12px;
      line-height: 1.45;
      color: #d1d5db;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 520px;
      overflow: auto;
    }
    @media (max-width: 1100px) {
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="hero">
      <h1>Task Manager API: Detailed Execution Screens</h1>
      <p>Generated at: ${escapeHtml(data.generatedAt)} | Base URL: http://localhost:3000/api</p>
    </header>
    ${screensHtml}
  </div>
</body>
</html>`;

await writeFile(reportPath, html, 'utf8');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
await page.goto(`file://${reportPath}`);
await page.waitForTimeout(800);

await page.screenshot({ path: path.join(screenshotsDir, '00-full-report.png'), fullPage: true });

const sections = page.locator('.screen');
const count = await sections.count();

for (let i = 0; i < count; i += 1) {
  const section = sections.nth(i);
  await section.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const box = await section.boundingBox();
  const filename = await section.getAttribute('data-filename');

  if (!box || !filename) continue;

  const x = Math.max(0, box.x - 6);
  const y = Math.max(0, box.y - 6);
  const width = Math.min(1600 - x, box.width + 12);
  const height = Math.min(1100 - y, box.height + 12);

  await page.screenshot({
    path: path.join(screenshotsDir, `${filename}.png`),
    clip: { x, y, width, height },
  });
}

await browser.close();

console.log(`Generated ${count + 1} screenshots in ${screenshotsDir}`);
