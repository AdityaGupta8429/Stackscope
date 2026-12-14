import { jsPDF } from 'jspdf';
import { CATEGORIES, METRIC_INFO, SCORE_INFO } from './catalog.js';

const INK = [27, 29, 34];
const MUTED = [119, 116, 108];
const COBALT = [58, 75, 255];
const LINE = [218, 214, 204];
const PAGE = { w: 210, h: 297, m: 18 };
const WIDTH = PAGE.w - PAGE.m * 2;

/** The built-in PDF fonts only cover Latin-1, so other characters are replaced, not garbled. */
const clean = (value) => String(value ?? '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...')
  .replace(/ | /g, ' ')
  .replace(/[^\x20-\x7e\xa1-\xff\n]/g, '?');

export function buildPdf(report, performance = {}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = PAGE.m;

  const room = (needed) => {
    if (y + needed > PAGE.h - PAGE.m - 6) {
      doc.addPage();
      y = PAGE.m;
    }
  };
  const write = (value, { size = 9.5, color = INK, style = 'normal', x = PAGE.m, width = WIDTH, gap = 1.2 } = {}) => {
    doc.setFont('helvetica', style).setFontSize(size).setTextColor(...color);
    const leading = size * 0.46;
    for (const line of doc.splitTextToSize(clean(value), width)) {
      room(leading);
      doc.setFont('helvetica', style).setFontSize(size).setTextColor(...color);
      doc.text(line, x, y + leading * 0.75);
      y += leading;
    }
    y += gap;
  };
  const rule = () => {
    doc.setDrawColor(...LINE).setLineWidth(0.2).line(PAGE.m, y, PAGE.w - PAGE.m, y);
    y += 3;
  };
  const section = (title) => {
    room(24);
    y += 6;
    write(title, { size: 15, style: 'bold', gap: 2 });
    rule();
  };
  const row = (label, value) => {
    room(6);
    const top = y;
    const page = doc.getNumberOfPages();
    write(label, { color: MUTED, width: 46, gap: 0 });
    const afterLabel = y;
    if (doc.getNumberOfPages() === page) y = top;
    write(value || 'Not found', { x: PAGE.m + 50, width: WIDTH - 50, gap: 0 });
    y = Math.max(y, afterLabel) + 1.6;
  };

  // Brand
  doc.setFillColor(...COBALT).triangle(18, 20.5, 22, 18.5, 26, 20.5, 'F').triangle(18, 20.5, 22, 22.5, 26, 20.5, 'F');
  doc.setDrawColor(...COBALT).setLineWidth(0.5).lines([[4, 2], [4, -2]], 18, 23).lines([[4, 2], [4, -2]], 18, 25.5);
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...INK).text('STACKSCOPE', 29, 23.5);
  // Make the brand mark and wordmark clickable in exported PDFs.
  // The PDF points to the same origin that generated the report.
  doc.link(17, 16, 48, 11, { url: 'https://stackscope-063n.onrender.com/' });
  doc.setFont('times', 'italic').setFontSize(10).setTextColor(...MUTED).text("Understand what's behind every website.", PAGE.w - PAGE.m, 23.5, { align: 'right' });
  y = 34;
  write(report.host, { size: 24, style: 'bold', gap: 3 });
  write(`Technology intelligence report. Scanned ${new Date(report.scannedAt).toUTCString()}.`, { color: MUTED });

  section('Overview');
  row('Website URL', report.url);
  row('Page title', report.title);
  row('Description', report.description);
  row('HTTP status', String(report.status));
  row('Technologies detected', String(report.technologies.length));
  for (const note of report.limitations) write(`Note: ${note}`, { color: MUTED, size: 8.5 });

  section('Technology findings');
  if (!report.technologies.length) write('No technology had enough public evidence to be listed.');
  for (const [id, name] of CATEGORIES) {
    const list = report.technologies.filter((t) => t.category === id);
    if (!list.length) continue;
    room(16);
    write(name, { size: 8.5, color: COBALT, style: 'bold' });
    for (const t of list) {
      room(12);
      write(`${t.name}  (${t.confidence} confidence)`, { style: 'bold', gap: 0.4 });
      write(t.description, { color: MUTED, size: 8.5, gap: 0.4 });
      for (const e of t.evidence) write(`- ${e}`, { size: 8, x: PAGE.m + 3, width: WIDTH - 3, gap: 0 });
      y += 2.5;
    }
  }

  section('Performance metrics');
  for (const strategy of ['mobile', 'desktop']) {
    const result = performance[strategy];
    write(strategy === 'mobile' ? 'Mobile' : 'Desktop', { style: 'bold' });
    if (!result?.ok) {
      write(result?.message || 'Not measured when this report was exported.', { color: MUTED });
      continue;
    }
    for (const [key, label] of SCORE_INFO) row(label, result.scores[key] === null ? 'Not available' : `${result.scores[key]} / 100`);
    for (const [key, [label]] of Object.entries(METRIC_INFO)) row(label, result.metrics[key]?.display || 'Not available');
  }

  section('SEO findings');
  if (!report.seo) write('SEO inspection was not possible for this scan.');
  else {
    for (const f of report.seo.findings) row(`${f.label} (${f.status})`, f.detail);
    row('Heading counts', Object.entries(report.seo.headingCounts).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('  '));
    row('robots.txt', report.seo.robots.txt.found ? (report.seo.robots.txt.blocksAll ? 'Found. Disallows all crawling.' : 'Found.') : 'Not found');
  }

  section('Security configuration');
  write(report.security.note, { color: MUTED, size: 8.5 });
  for (const c of report.security.checks) row(c.name, `${c.status.toUpperCase()}. ${c.detail}`);

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTED);
    doc.text(clean(`STACKSCOPE  |  ${report.host}`), PAGE.m, PAGE.h - 9);
    doc.text(`${i} / ${pages}`, PAGE.w - PAGE.m, PAGE.h - 9, { align: 'right' });
  }
  return doc;
}

export function downloadPdf(report, performance) {
  const name = report.host.replace(/[^a-z0-9.-]/gi, '-');
  buildPdf(report, performance).save(`stackscope-${name}-${report.scannedAt.slice(0, 10)}.pdf`);
}
