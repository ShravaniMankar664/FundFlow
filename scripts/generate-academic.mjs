import fs from 'node:fs';
import path from 'node:path';
import pptxgen from 'pptxgenjs';
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, PageNumber, Packer,
  Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';

const root = process.cwd();
const output = path.join(root, 'presentation');
const navy = '081321';
const panel = '101F31';
const white = 'F4F7FF';
const muted = '9CAFC6';
const cyan = '56E0CE';
const blue = '8DA7FF';
const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'FundFlow project';
pptx.subject = 'FundFlow university presentation';
pptx.title = 'FundFlow: Milestone Escrow Crowdfunding';
pptx.company = 'FundFlow academic project';
pptx.lang = 'en-US';
pptx.theme = { headFontFace: 'Aptos Display', bodyFontFace: 'Aptos', lang: 'en-US' };

function base(slide, section, number) {
  slide.background = { color: navy };
  slide.addText('FUNDFLOW', { x: 0.55, y: 0.32, w: 2, h: 0.3, fontFace: 'Aptos', fontSize: 11, bold: true, charSpacing: 2, color: cyan, margin: 0 });
  slide.addText(section.toUpperCase(), { x: 9.3, y: 0.34, w: 3.45, h: 0.25, fontFace: 'Aptos', fontSize: 9, charSpacing: 1.2, color: muted, align: 'right', margin: 0 });
  slide.addShape(pptx.ShapeType.line, { x: 0.55, y: 0.78, w: 12.25, h: 0, line: { color: '26364B', width: 1 } });
  slide.addText(String(number).padStart(2, '0'), { x: 12.25, y: 7.08, w: 0.45, h: 0.2, fontSize: 9, color: muted, align: 'right', margin: 0 });
}
function heading(slide, title, subtitle) {
  slide.addText(title, { x: 0.7, y: 1.05, w: 11.8, h: 0.58, fontFace: 'Aptos Display', fontSize: 30, bold: true, color: white, margin: 0, breakLine: false });
  if (subtitle) slide.addText(subtitle, { x: 0.72, y: 1.72, w: 11.7, h: 0.5, fontSize: 13, color: muted, margin: 0, breakLine: false });
}
function card(slide, x, y, w, h, title, body, accent = cyan) {
  slide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: panel }, line: { color: '263A50', width: 1 } });
  slide.addShape(pptx.ShapeType.rect, { x: x + 0.18, y: y + 0.2, w: 0.06, h: 0.35, fill: { color: accent }, line: { color: accent } });
  slide.addText(title, { x: x + 0.38, y: y + 0.17, w: w - 0.55, h: 0.35, fontSize: 15, bold: true, color: white, margin: 0 });
  slide.addText(body, { x: x + 0.25, y: y + 0.72, w: w - 0.5, h: h - 0.9, fontSize: 11.5, color: muted, breakLine: false, valign: 'top', margin: 0.02, paraSpaceAfterPt: 6, fit: 'shrink' });
}

// Slide 1 — title
{
  const s = pptx.addSlide(); base(s, 'Title', 1);
  s.addText('MILESTONE ESCROW\nCROWDFUNDING', { x: 0.78, y: 1.5, w: 7.3, h: 1.4, fontFace: 'Aptos Display', fontSize: 31, bold: true, color: white, breakLine: false, margin: 0, fit: 'shrink' });
  s.addText('FundFlow', { x: 0.78, y: 3.02, w: 6.3, h: 0.82, fontFace: 'Aptos Display', fontSize: 47, bold: true, color: blue, margin: 0 });
  s.addText('A Milestone-Escrow Crowdfunding Platform with\nContributor-Governed Fund Release on Ethereum', { x: 0.82, y: 4.03, w: 7.2, h: 0.75, fontSize: 17, color: muted, breakLine: false, margin: 0 });
  s.addText('[Student name]   ·   [Course]   ·   [College]', { x: 0.82, y: 5.65, w: 7.3, h: 0.34, fontSize: 12, color: white, margin: 0 });
  s.addText('LOCAL ACADEMIC PROTOTYPE  ·  NO REAL FUNDS', { x: 0.82, y: 6.28, w: 6.9, h: 0.25, fontSize: 9, charSpacing: 1, color: cyan, margin: 0 });
  s.addShape(pptx.ShapeType.ellipse, { x: 9.1, y: 2.05, w: 2.15, h: 2.15, fill: { color: '132A40' }, line: { color: cyan, width: 1.5 } });
  s.addText('ESCROW', { x: 9.38, y: 2.91, w: 1.6, h: 0.3, align: 'center', fontSize: 13, bold: true, color: cyan, margin: 0 });
  for (const [x, y, t] of [[8.05, 1.45, 'CONTRIBUTORS'], [11.05, 1.75, 'MILESTONE 01'], [8.1, 4.55, 'MILESTONE 02'], [11.15, 4.25, 'RELEASE']]) {
    s.addShape(pptx.ShapeType.ellipse, { x, y, w: 0.16, h: 0.16, fill: { color: blue }, line: { color: blue } });
    s.addText(t, { x: x - 0.45, y: y + 0.25, w: 1.55, h: 0.22, fontSize: 8, charSpacing: 0.5, color: muted, align: 'center', margin: 0 });
    s.addShape(pptx.ShapeType.line, { x: x + 0.08, y: y + 0.08, w: (x < 9 ? 1.5 : -1.4), h: (y < 3 ? 0.8 : -0.8), line: { color: '3D6685', width: 1, dash: 'dash' } });
  }
}

// Slide 2 — problem
{
  const s = pptx.addSlide(); base(s, 'Problem statement', 2); heading(s, 'Trust needs a visible release path.', 'FundFlow focuses on accountability after a campaign receives contributions.');
  card(s, 0.72, 2.55, 3.75, 2.55, 'Release visibility', 'Contributors may have limited visibility into how release decisions are made after fundraising.', cyan);
  card(s, 4.78, 2.55, 3.75, 2.55, 'Stage accountability', 'An all-at-once distribution can make it harder to connect funding with staged project progress.', blue);
  card(s, 8.84, 2.55, 3.75, 2.55, 'Failure handling', 'Approval rules, missed milestones, and proportional refunds need clear, inspectable conditions.', 'B49AFF');
  s.addText('A focused problem statement — not a claim that every crowdfunding service lacks safeguards.', { x: 0.83, y: 5.75, w: 11.4, h: 0.35, fontSize: 12, italic: true, color: muted, margin: 0 });
}

// Slide 3 — solution
{
  const s = pptx.addSlide(); base(s, 'Solution', 3); heading(s, 'Fund. Review. Vote. Release.', 'A fixed contract lifecycle makes each transition inspectable.');
  const steps = [
    ['01  FUND', 'Contributions enter an independent escrow for each campaign.'],
    ['02  EVIDENCE', 'Creator commits a file digest and reference for the current milestone.'],
    ['03  VOTE', 'Contribution-weighted voters need 50% participation quorum; yes must exceed no.'],
    ['04  RELEASE / REFUND', 'Approved allocations become claimable; failure enables proportional refunds.'],
  ];
  steps.forEach(([t, b], i) => { const x = 0.72 + i * 3.13; card(s, x, 2.62, 2.83, 2.4, t, b, [cyan, blue, 'B49AFF', cyan][i]); if (i < 3) s.addText('→', { x: x + 2.86, y: 3.5, w: 0.25, h: 0.35, fontSize: 20, color: cyan, align: 'center', margin: 0 }); });
  s.addText('Rules are enforced in Solidity. The API and SQLite do not control escrowed ETH.', { x: 0.85, y: 5.72, w: 11.6, h: 0.35, fontSize: 13, bold: true, color: white, align: 'center', margin: 0 });
}

// Slide 4 — stack
{
  const s = pptx.addSlide(); base(s, 'Technology used', 4); heading(s, 'A web application around a contract core.', 'The stack is local-first and uses pinned workspace dependencies.');
  const technologies = [
    ['SMART CONTRACTS', 'Solidity · EVM · OpenZeppelin', cyan], ['LOCAL CHAIN', 'Hardhat 3 · Node test runner', blue],
    ['WEB APP', 'React 19 · TypeScript · Vite', 'B49AFF'], ['WALLET + RPC', 'Wagmi · Viem · injected wallet', cyan],
    ['API', 'Express · Zod · SIWE-style session', blue], ['DATA', 'Prisma · SQLite · decimal wei strings', 'B49AFF'],
    ['VERIFICATION', 'Vitest · Supertest · Playwright', cyan], ['GRAPHICS', 'React Three Fiber · Three.js · SVG fallback', blue],
  ];
  technologies.forEach(([t, b, c], i) => card(s, 0.72 + (i % 4) * 3.14, 2.45 + Math.floor(i / 4) * 1.72, 2.83, 1.42, t, b, c));
  s.addText('No public deployment or real ETH is used.', { x: 0.82, y: 6.35, w: 11.6, h: 0.28, fontSize: 11, color: muted, align: 'center', margin: 0 });
}

// Slide 5 — verified working app capture
{
  const s = pptx.addSlide(); base(s, 'System working', 5); heading(s, 'From factory creation to campaign state.', 'Local browser capture · local chain 31337 · simulated ETH only');
  const imagePath = path.join(output, 'screenshots/06-campaign-detail.png');
  if (fs.existsSync(imagePath)) {
    const png = fs.readFileSync(imagePath);
    const imageWidth = png.readUInt32BE(16);
    const imageHeight = png.readUInt32BE(20);
    const scale = Math.min(7.2 / imageWidth, 4.35 / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    s.addImage({ path: imagePath, x: 0.68 + (7.2 - w) / 2, y: 2.35 + (4.35 - h) / 2, w, h });
  }
  else s.addText('Screenshot asset missing — run npm test to capture it.', { x: 0.8, y: 3, w: 6.5, h: 1, color: 'FF8888', fontSize: 14 });
  card(s, 8.15, 2.45, 4.42, 1.12, '1  Create', 'Factory deploys a separate escrow.', cyan);
  card(s, 8.15, 3.78, 4.42, 1.12, '2  Contribute + evidence', 'Wallet signs; contract stores rules and digest.', blue);
  card(s, 8.15, 5.11, 4.42, 1.12, '3  Vote → release or refund', 'Contract resolves weighted vote and claims.', 'B49AFF');
  s.addText('8 browser tests passed · 9 contract tests passed · 17 API tests passed', { x: 0.8, y: 6.75, w: 11.3, h: 0.24, fontSize: 9, color: cyan, margin: 0 });
}

// Slide 6 — conclusion
{
  const s = pptx.addSlide(); base(s, 'Conclusion and future scope', 6); heading(s, 'Transparent rules — with honest limits.', 'What the prototype demonstrates and what it does not claim.');
  card(s, 0.72, 2.45, 3.8, 2.65, 'Demonstrated', 'Independent escrow · sequential milestones · weighted voting · fixed-pool refunds · local browser/API tests.', cyan);
  card(s, 4.78, 2.45, 3.8, 2.65, 'Limitations', 'Local prototype · not audited · hash proves byte integrity, not truth · larger contributors carry more voting weight.', blue);
  card(s, 8.84, 2.45, 3.8, 2.65, 'Next work', 'Finish materialized indexing and reorg replay · verify published metadata · complete evidence E2E · accessibility and independent review.', 'B49AFF');
  s.addText('Not suitable for real funds or public deployment.', { x: 0.82, y: 5.85, w: 11.6, h: 0.36, fontSize: 14, bold: true, color: cyan, align: 'center', margin: 0 });
}

await pptx.writeFile({ fileName: path.join(output, 'FUNDFLOW_6_SLIDES.pptx') });

// Produce an editable DOCX report from the maintained Markdown report source.
const markdown = fs.readFileSync(path.join(root, 'docs/academic/PROJECT_REPORT.md'), 'utf8');
const lines = markdown.split(/\r?\n/);
const children = [];
const bodyRun = (text) => new TextRun({ text: clean(text), font: 'Times New Roman', size: 24 });
function clean(text) { return text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '').replace(/\[(.*?)\]\((.*?)\)/g, '$1'); }
const border = { style: BorderStyle.SINGLE, size: 1, color: 'B8C3D1' };
const tableBorders = { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border };
for (let i = 0; i < lines.length;) {
  const line = lines[i].trim();
  if (!line || line.startsWith('>')) { i++; continue; }
  if (line.startsWith('```')) { i++; while (i < lines.length && !lines[i].startsWith('```')) i++; i++; continue; }
  if (line.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) {
      const row = lines[i].trim().split('|').slice(1, -1).map((cell) => cell.trim());
      if (!row.every((cell) => /^:?-{3,}:?$/.test(cell))) rows.push(row);
      i++;
    }
    if (rows.length) {
      const count = Math.max(...rows.map((row) => row.length));
      const widths = Array(count).fill(Math.floor(9000 / count));
      const tableRows = rows.map((row, r) => new TableRow({ children: Array.from({ length: count }, (_, col) => new TableCell({
        width: { size: widths[col], type: WidthType.DXA },
        shading: r === 0 ? { fill: 'E7EEF7' } : undefined,
        children: [new Paragraph({ alignment: AlignmentType.LEFT, spacing: { line: 280 }, children: [new TextRun({ text: clean(row[col] ?? ''), font: 'Times New Roman', size: 20, bold: r === 0 })] })],
      })) }));
      children.push(new Table({ width: { size: 9000, type: WidthType.DXA }, columnWidths: widths, rows: tableRows, borders: tableBorders }));
      children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
    }
    continue;
  }
  const h = /^(#{1,3})\s+(.*)$/.exec(line);
  if (h) {
    const level = h[1].length;
    const title = clean(h[2]);
    children.push(new Paragraph({ heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3, keepNext: true, spacing: { before: level === 1 ? 300 : 200, after: 120, line: 360 }, children: [new TextRun({ text: title, font: 'Times New Roman', size: level === 1 ? 32 : level === 2 ? 28 : 24, bold: true, color: '15243A' })] }));
    i++; continue;
  }
  const list = /^([-*]|\d+\.)\s+(.*)$/.exec(line);
  if (list) {
    const bullet = list[1] === '-' || list[1] === '*';
    children.push(new Paragraph({ bullet: bullet ? { indent: 360 } : undefined, alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 80 }, children: [bodyRun(bullet ? list[2] : `${list[1]} ${list[2]}`)] }));
    i++; continue;
  }
  if (line.startsWith('---')) { i++; continue; }
  children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 120 }, children: [bodyRun(line)] }));
  i++;
}
const report = new Document({
  creator: 'FundFlow project', title: 'FundFlow Project Report', subject: 'Milestone escrow crowdfunding',
  styles: { default: { document: { run: { font: 'Times New Roman', size: 24 }, paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 120 } } } } },
  sections: [{ properties: { page: { margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } }, footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Page ', font: 'Times New Roman', size: 20 }), PageNumber.CURRENT] })] }) }, children }],
});
fs.writeFileSync(path.join(root, 'docs/academic/FUNDFLOW_PROJECT_REPORT.docx'), await Packer.toBuffer(report));
console.log('Generated exactly 6 slides and a formatted editable report.');
