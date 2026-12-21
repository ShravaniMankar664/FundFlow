import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const directory = path.resolve('docs/academic/diagrams/rendered');
const requested = new Set(process.argv.slice(2).map((number) => `figure-1-${number}.svg`));
const diagrams = fs.readdirSync(directory).filter((file) => file.endsWith('.svg') && (!requested.size || requested.has(file))).sort();
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  for (const file of diagrams) {
    await page.setContent(fs.readFileSync(path.join(directory, file), 'utf8'));
    await page.locator('svg').screenshot({ path: path.join(directory, file.replace(/\.svg$/, '.png')) });
  }
} finally {
  await browser.close();
}
console.log(`Rendered ${diagrams.length} PNG fallbacks in ${directory}`);
