import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'docs/academic/PROJECT_REPORT.md'), 'utf8');
const imageDir = path.join(root, 'docs/academic/diagrams/rendered');
const shotDir = path.join(root, 'presentation/screenshots');
const outIndex = process.argv.indexOf('--output');
const out = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1]) : path.join(root, 'docs/academic/FUNDFLOW_PROJECT_REPORT.pdf');
const escape = (v) => v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const inline = (v) => escape(v).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2">$1</a>');
const diagramCaptions={1:['6.1','System Architecture'],2:['5.1','Use-Case Diagram'],3:['5.2','DFD Level 0 — Context Diagram'],4:['5.3','DFD Level 1 — Campaign Flow'],5:['5.4','Entity Relationship Diagram — Projection Schema'],6:['6.3','Smart-Contract Architecture'],7:['5.6','Campaign State Diagram'],8:['5.5','Milestone Activity'],9:['6.4','Milestone Voting Sequence'],10:['6.5','Refund Sequence'],11:['6.6','Evidence Verification Sequence'],12:['6.2','FundFlow Contract Class Diagram']};
const figure=(n)=>{const [number,title]=diagramCaptions[n];return `<figure><img src="data:image/svg+xml;base64,${fs.readFileSync(path.join(imageDir,`figure-1-${n}.svg`)).toString('base64')}" alt="Figure ${number} — ${title}"><figcaption>Figure ${number} — ${title}</figcaption></figure>`;};
const screenshots=[['01-landing.png','Figure A.1 — FundFlow landing page (local Playwright capture)'],['02-campaign-explorer.png','Figure A.2 — Campaign explorer (local Playwright capture)'],['03-campaign-creation.png','Figure A.3 — Campaign creation wizard (local Playwright capture)'],['04-wallet-connected.png','Figure A.4 — Connected local wallet (local Playwright capture)'],['05-wallet-dashboard.png','Figure A.5 — Local wallet dashboard (local Playwright capture)'],['06-campaign-detail.png','Figure A.6 — Campaign detail (local Playwright capture)'],['07-evidence-verification.png','Figure A.7 — Evidence verification (local Playwright capture)']];
const content=[]; let i=0;
while(i<source.split(/\r?\n/).length){
 const lines=source.split(/\r?\n/); const line=lines[i].trim();
 if(!line || line.startsWith('>') || line==='---'){i++;continue;}
 if(line.startsWith('```')){i++;while(i<lines.length&&!lines[i].startsWith('```'))i++;i++;continue;}
 const caption=/^\*\*(Table\s+[A-Z]?\d+(?:\.\d+)?)\s+[—–-]\s*(.*?)\*\*$/.exec(line);if(caption){content.push(`<div class="table-caption">${inline(caption[1]+' — '+caption[2])}</div>`);i++;continue;}
 if(line.startsWith('|')){
  const rows=[];while(i<lines.length&&lines[i].trim().startsWith('|')){const r=lines[i].trim().split('|').slice(1,-1).map(x=>x.trim());if(!r.every(x=>/^:?-{3,}:?$/.test(x)))rows.push(r);i++;}
  if(rows.length){const m=rows[0][0].match(/^(Table\s+[A-Z]?\d+(?:\.\d+)?)\s+[—–-]\s*(.*)$/);let caption='';if(m){caption=`<div class="table-caption">${inline(m[1]+' — '+m[2])}</div>`;rows[0][0]=m[1].startsWith('Table B')?'Test ID':'Check';}content.push(`${caption}<table>${rows.map((r,j)=>`<tr>${r.map(c=>j===0?`<th>${inline(c)}</th>`:`<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table>`);}continue;
 }
 const h=/^(#{1,4})\s+(.*)$/.exec(line);
 if(h){const level=Math.min(h[1].length,3),title=h[2].replace(/^\*\*|\*\*$/g,'');const chapter=h[1].length===2&&/^\d+\.\s/.test(title);const pageStarts=['Certificate template','Declaration','Acknowledgement','Abstract','Contents','List of Figures','List of Tables','1. Synopsis','2. Technical Keywords','3. Introduction','4. Problem Definition and Scope','5. Software Requirement Specification','6. Detailed Design Document Using Appendix A and B','7. Project Implementation','8. Software Testing','References','Appendix A. Figures and genuine screenshots','Appendix B. Test cases'];const classes=[pageStarts.includes(title)?'new-page':'',chapter?'chapter-heading':'',title==='FundFlow Project Report'?'cover-title':''].filter(Boolean).join(' ');const attrs=classes?` class="${classes}"`:'';content.push(`<h${level}${attrs}>${inline(title)}</h${level}>`);i++;continue;}
 const list=/^([-*]|\d+\.)\s+(.*)$/.exec(line);if(list){const ordered=/\d+\./.test(list[1]);const tag=ordered?'ol':'ul';const items=[];while(i<lines.length){const x=/^\s*([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);if(!x)break;items.push(`<li>${inline(x[2])}</li>`);i++;}content.push(`<${tag}>${items.join('')}</${tag}>`);continue;}
 content.push(`<p>${inline(line)}</p>`);
 if(line.includes('Figure 6.1 summarizes'))content.push(figure(1));
 if(line.includes('Figure 5.1 shows'))content.push(figure(2));
 if(line.includes('Figure 5.2 presents'))content.push(figure(3));
 if(line.includes('Figure 5.3 presents'))content.push(figure(4));
 if(line.includes('Figure 5.4 shows'))content.push(figure(5));
 if(line.includes('Figure 6.2 presents'))content.push(figure(12));
 if(line.includes('Figure 6.3 shows'))content.push(figure(6));
 if(line.includes('Figure 5.6 shows'))content.push(figure(7));
 if(line.includes('Figure 5.5 shows'))content.push(figure(8));
 if(line.includes('Figure 6.4 shows'))content.push(figure(9));
 if(line.includes('Figure 6.5 shows'))content.push(figure(10));
 if(line.includes('Figure 6.6 shows'))content.push(figure(11));
 if(line.startsWith('The editable Mermaid design sources'))for(const [f,c] of screenshots)content.push(`<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(shotDir,f)).toString('base64')}" alt="${c}"><figcaption>${c}</figcaption></figure>`);
 i++;
}
const font='/mnt/c/Windows/Fonts/times.ttf';const fontFace=fs.existsSync(font)?`@font-face{font-family:ReportTimes;src:url(data:font/ttf;base64,${fs.readFileSync(font).toString('base64')})}`:'';
const html=`<!doctype html><html><head><meta charset="utf-8"><style>${fontFace}
@page{size:A4;margin:20mm 19mm 22mm}*{box-sizing:border-box}body{font-family:ReportTimes,"Times New Roman",serif;font-size:12pt;line-height:1.5;color:#111;text-align:justify}h1{font-size:16pt;text-align:left;margin:18pt 0 10pt}h1.cover-title{font-size:24pt;text-align:center;margin:36pt 0 20pt}h2,h3{font-size:14pt;text-align:left;margin:14pt 0 8pt}h2.chapter-heading{font-size:16pt;font-weight:bold}p{margin:0 0 8pt}li{margin:0 0 4pt}ul,ol{padding-left:24pt;margin:4pt 0 10pt}table{width:100%;border-collapse:collapse;margin:0 0 14pt;page-break-inside:auto;font-size:10pt}tr{page-break-inside:avoid}th,td{border:0.6pt solid #8392a2;padding:5pt 6pt;vertical-align:top}th{background:#e7eef7;text-align:left}.table-caption,figcaption{text-align:center;font-weight:bold;font-size:11pt;margin:5pt 0 9pt}figure{margin:10pt auto 14pt;text-align:center;page-break-inside:avoid}figure img{max-width:100%;max-height:225mm;object-fit:contain}code{font-family:monospace;font-size:10pt}.new-page{break-before:page}a{color:#111;text-decoration:none} </style></head><body>${content.join('\n')}</body></html>`;
const browser=await chromium.launch({headless:true});
try{const page=await browser.newPage({viewport:{width:1200,height:1600}});await page.emulateMedia({media:'print'});await page.setContent(html,{waitUntil:'load'});await page.screenshot({path:'/tmp/fundflow-report-preview.png'});await page.pdf({path:out,format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="width:100%;font:9pt Times New Roman;text-align:right;padding-right:19mm">Page <span class="pageNumber"></span></div>',margin:{top:'20mm',right:'19mm',bottom:'22mm',left:'19mm'},preferCSSPageSize:true});console.log(`Wrote ${out}`);}finally{await browser.close();}
