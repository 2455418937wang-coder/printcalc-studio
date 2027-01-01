import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const shotDir = path.join(rootDir, 'verify-screenshots');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath = path.join(dir, reqPath === '/' ? 'index.html' : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(dir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function findCachedChromium() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (!base || !fs.existsSync(base)) return undefined;
  const dirs = fs.readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-') || d.startsWith('chromium-'));
  dirs.sort().reverse();
  for (const dir of dirs) {
    const candidates = [
      path.join(base, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
      path.join(base, dir, 'chrome-win64', 'chrome.exe'),
      path.join(base, dir, 'chrome-win', 'chrome.exe'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  return undefined;
}

async function main() {
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ not found. Run npm run build first.');
  }
  fs.mkdirSync(shotDir, { recursive: true });

  const { server, url } = await startStaticServer(distDir);
  let browser;
  const consoleErrors = [];
  const pageErrors = [];

  try {
    const executablePath = findCachedChromium();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByText('PrintCalc').first().waitFor({ state: 'visible' });

    // Load 8-page sample PDF
    await page.getByRole('button', { name: '加载 8 页示例讲义' }).click();
    await page.getByText('考研核心笔记示例（8页）.pdf').waitFor({ state: 'visible' });
    await page.getByText(/预估省墨/).waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(400);

    // Screenshot desktop 2-up ink-saved preview
    await page.screenshot({ path: path.join(shotDir, 'desktop-2up.png'), fullPage: true });

    // Switch to 4-up and compare view
    await page.getByRole('button', { name: /4 合 1/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: '并排对比' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(shotDir, 'desktop-4up-compare.png') });

    // Switch back to ink-saved preview & test PDF download
    await page.getByRole('button', { name: '省墨预览' }).click();
    await page.waitForTimeout(300);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '导出当前拼版 PDF' }).click(),
    ]);
    const suggested = download.suggestedFilename();
    const dlPath = await download.path();
    const dlSize = dlPath ? fs.statSync(dlPath).size : 0;
    if (!suggested.endsWith('.pdf') || dlSize < 1000) {
      throw new Error(`Invalid downloaded PDF: ${suggested}, size=${dlSize}`);
    }

    // Open Upgrade Modal & verify dual checkout links
    await page.getByRole('button', { name: '升级 Pro 批量版' }).click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    const ifdianHref = await page.getByRole('link', { name: /爱发电买断/ }).getAttribute('href');
    const xianyuHref = await page.getByRole('link', { name: /闲鱼直拍/ }).getAttribute('href');
    if (
      ifdianHref !== 'https://ifdian.net/item/b330d68c04ca11f2833e525400c8052f' ||
      xianyuHref !== 'https://www.goofish.com/item?id=1110698019365'
    ) {
      throw new Error(`Checkout URLs mismatch: ifdian=${ifdianHref}, xianyu=${xianyuHref}`);
    }
    await page.screenshot({ path: path.join(shotDir, 'desktop-upgrade-modal.png') });

    // Activate a real signed PrintCalc key if .secrets/sample-keys.json exists
    const sampleKeysPath = path.join(rootDir, '.secrets', 'sample-keys.json');
    let proActivated = false;
    if (fs.existsSync(sampleKeysPath)) {
      const keys = JSON.parse(fs.readFileSync(sampleKeysPath, 'utf8'));
      const firstKey = keys[0]?.license;
      if (firstKey) {
        await page.getByPlaceholder(/PRINTCALC-PRO/).fill(firstKey);
        await page.getByRole('button', { name: '立即激活' }).click();
        await page.getByText(/激活成功/).waitFor({ state: 'visible', timeout: 5000 });
        proActivated = true;
      }
    }
    await page.getByRole('button', { name: '关闭弹窗' }).click();

    // Verify footer cross-link to MoCard
    const mocardHref = await page.getByRole('link', { name: /墨卡 MoCard/ }).getAttribute('href');
    if (!mocardHref || !mocardHref.includes('mocard')) {
      throw new Error(`Missing MoCard cross-link in footer: ${mocardHref}`);
    }

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(shotDir, 'mobile-390.png') });

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Runtime errors detected!\nConsole: ${JSON.stringify(consoleErrors)}\nPage: ${JSON.stringify(pageErrors)}`
      );
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          download: { filename: suggested, bytes: dlSize },
          checkoutLinks: { ifdianHref, xianyuHref, mocardHref },
          proActivated,
          consoleErrors: consoleErrors.length,
          pageErrors: pageErrors.length,
          screenshots: fs.readdirSync(shotDir),
        },
        null,
        2
      )
    );
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
