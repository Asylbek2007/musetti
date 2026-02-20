import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const outputDir = path.resolve('screenshots/frontend-ui');
await mkdir(outputDir, { recursive: true });

const desktopShots = [];
const mobileShots = [];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1500, height: 1200 } });
const page = await context.newPage();

async function shot(name) {
  const file = `${name}.png`;
  const target = path.join(outputDir, file);
  await page.screenshot({ path: target, fullPage: true });
  desktopShots.push(file);
}

const stamp = Date.now();
const titleA = `UI Snapshot ${stamp} - Planning`;
const titleB = `UI Snapshot ${stamp} - Bugfix`;
const titleC = `UI Snapshot ${stamp} - Testing`;

async function waitShort() {
  await page.waitForTimeout(700);
}

async function createTask(title, description, status, priority) {
  await page.fill('input[name="create-title"]', title);
  await page.fill('textarea[name="create-description"]', description);
  await page.selectOption('select[name="create-status"]', status);
  await page.selectOption('select[name="create-priority"]', priority);
  await page.click('[data-testid="create-submit"]');
  await page.waitForSelector(`.task-card:has-text("${title}")`, { timeout: 10000 });
  await waitShort();
}

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.waitForSelector('[data-testid="login-form"]');
await shot('01-login-desktop');

await page.fill('input[name="username"]', 'admin');
await page.fill('input[name="password"]', 'admin123');
await page.click('[data-testid="login-submit"]');
await page.waitForSelector('[data-testid="tasks-list"]', { timeout: 10000 });
await waitShort();
await shot('02-dashboard-desktop');

await createTask(titleA, 'Collect priorities for next sprint', 'TODO', 'HIGH');
await createTask(titleB, 'Patch production payment webhook issue', 'IN_PROGRESS', 'MEDIUM');
await createTask(titleC, 'Expand service tests for tasks module', 'DONE', 'LOW');
await shot('03-after-create-desktop');

await page.selectOption('select[name="filter-status"]', 'TODO');
await page.click('[data-testid="filters-apply"]');
await page.waitForSelector(`.task-card:has-text("${titleA}")`, { timeout: 10000 });
await waitShort();
await shot('04-filter-status-todo-desktop');

await page.selectOption('select[name="filter-priority"]', 'HIGH');
await page.click('[data-testid="filters-apply"]');
await page.waitForSelector(`.task-card:has-text("${titleA}")`, { timeout: 10000 });
await waitShort();
await shot('05-filter-priority-high-desktop');

await page.click('[data-testid="filters-reset"]');
await page.waitForSelector(`.task-card:has-text("${titleB}")`, { timeout: 10000 });
await waitShort();
await shot('06-filters-reset-desktop');

const cardB = page.locator('.task-card', { hasText: titleB }).first();
await cardB.locator('select[name^="task-status-"]').selectOption('DONE');
await page.waitForTimeout(1200);
await shot('07-after-status-update-desktop');

await page.locator('.stats').screenshot({ path: path.join(outputDir, '08-stats-panel-desktop.png') });
desktopShots.push('08-stats-panel-desktop.png');

const cardA = page.locator('.task-card', { hasText: titleA }).first();
await cardA.getByRole('button', { name: 'Delete' }).click();
await page.waitForFunction(
  (title) => !Array.from(document.querySelectorAll('.task-card')).some((card) => card.textContent?.includes(title)),
  titleA,
  { timeout: 10000 },
);
await waitShort();
await shot('09-after-delete-desktop');

await shot('10-final-dashboard-desktop');

const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mobilePage = await mobileContext.newPage();

await mobilePage.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await mobilePage.waitForSelector('[data-testid="login-form"]');
await mobilePage.screenshot({ path: path.join(outputDir, '11-login-mobile.png'), fullPage: true });
mobileShots.push('11-login-mobile.png');

await mobilePage.fill('input[name="username"]', 'admin');
await mobilePage.fill('input[name="password"]', 'admin123');
await mobilePage.click('[data-testid="login-submit"]');
await mobilePage.waitForSelector('[data-testid="tasks-list"]', { timeout: 10000 });
await mobilePage.waitForTimeout(1000);
await mobilePage.screenshot({ path: path.join(outputDir, '12-dashboard-mobile.png'), fullPage: true });
mobileShots.push('12-dashboard-mobile.png');

await mobileContext.close();
await context.close();
await browser.close();

await writeFile(
  path.join(outputDir, 'ui-screenshots.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      desktop: desktopShots,
      mobile: mobileShots,
      createdTasks: [titleA, titleB, titleC],
    },
    null,
    2,
  ),
  'utf8',
);

console.log(`Saved ${desktopShots.length + mobileShots.length} screenshots to ${outputDir}`);
