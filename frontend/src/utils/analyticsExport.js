import {
  exportAnalyticsOverviewCsv,
  exportDecisionAnalyticsCsv,
} from '../services/api';

/**
 * Escape a single CSV cell safely per RFC 4180 and neutralize spreadsheet formula injection.
 */
export const escapeCsvCell = (rawValue) => {
  let str = rawValue === null || rawValue === undefined ? '' : String(rawValue);
  if (
    str.length > 0 &&
    (str.startsWith('=') ||
      str.startsWith('+') ||
      str.startsWith('@') ||
      str.startsWith('\t') ||
      str.startsWith('\r') ||
      (str.startsWith('-') && !/^-\d+(\.\d+)?$/.test(str)))
  ) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

const toCsvLine = (cells) => cells.map(escapeCsvCell).join(',');

const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const buildOverviewCsvText = (overview, filters = {}) => {
  const rows = [
    toCsvLine([
      'Section',
      'Metric / Label',
      'Value / Category',
      'Details / Votes',
      'Percentage / Score',
      'Rating / Status',
      'Created At',
    ]),
    toCsvLine([
      'Metadata',
      'Generated At',
      new Date().toISOString(),
      `Range=${filters.range || '7d'}`,
      `Category=${filters.category || 'All'}`,
      `Status=${filters.status || 'ALL'}`,
      `Sort=${filters.sort || 'votes'}`,
    ]),
    toCsvLine(['Platform KPI', 'Total Decisions', overview.totalDecisions ?? 0, '', '', '', '']),
    toCsvLine(['Platform KPI', 'Total Votes Cast', overview.totalVotes ?? 0, '', '', '', '']),
    toCsvLine(['Platform KPI', 'Total Registered Users', overview.totalUsers ?? 0, '', '', '', '']),
    toCsvLine(['Platform KPI', 'Participation Rate (%)', overview.participationRate ?? 0, '', '', '', '']),
    toCsvLine(['Platform KPI', 'Average Consensus Score (%)', overview.averageConsensusScore ?? 0, '', '', '', '']),
  ];

  (overview.categoryBreakdown || []).forEach((cat) => {
    rows.push(
      toCsvLine([
        'Category Breakdown',
        cat.category,
        `${cat.decisionCount} decisions`,
        `${cat.voteCount} votes`,
        `${cat.percentage}%`,
        '',
        '',
      ])
    );
  });

  (overview.voteVelocity || []).forEach((vel) => {
    rows.push(toCsvLine(['Vote Velocity', vel.date, vel.voteCount, 'votes', '', '', '']));
  });

  (overview.topDecisions || []).forEach((dec, index) => {
    rows.push(
      toCsvLine([
        `Top Decision #${index + 1}`,
        dec.title,
        dec.category || 'General',
        `${dec.totalVotes} votes`,
        `${dec.consensusScore ?? 0}%`,
        `${dec.consensusRating || 'Calculated'} (${dec.status || 'ACTIVE'})`,
        dec.createdAt || '',
      ])
    );
  });

  return `${rows.join('\n')}\n`;
};

export const buildDecisionCsvText = (detail) => {
  const rows = [
    toCsvLine(['Section', 'Field / Option / Date', 'Value / Votes', 'Percentage / Notes']),
    toCsvLine(['Summary', 'Decision ID', detail.decisionId, '']),
    toCsvLine(['Summary', 'Title', detail.title, '']),
    toCsvLine(['Summary', 'Category', detail.category || 'General', '']),
    toCsvLine(['Summary', 'Community', detail.communityName || 'Public', '']),
    toCsvLine(['Summary', 'Status', detail.status || 'ACTIVE', detail.choiceType || 'SINGLE']),
    toCsvLine(['Summary', 'Total Votes', detail.totalVotes ?? 0, '']),
    toCsvLine(['Summary', 'Unique Voters', detail.uniqueVoters ?? 0, '']),
    toCsvLine(['Summary', 'Consensus Score (%)', detail.consensusScore ?? 0, detail.consensusRating || '']),
    toCsvLine(['Summary', 'Created At', detail.createdAt || '', '']),
    toCsvLine(['Summary', 'Deadline', detail.deadline || '', '']),
  ];

  (detail.optionsBreakdown || []).forEach((opt) => {
    rows.push(toCsvLine(['Option Breakdown', opt.optionText, opt.voteCount, `${opt.percentage}%`]));
  });

  (detail.dailyTrends || []).forEach((trend) => {
    rows.push(toCsvLine(['Daily Trend', trend.date, trend.voteCount, 'votes']));
  });

  return `${rows.join('\n')}\n`;
};

export const downloadOverviewCsv = async (overview, filters = {}) => {
  const filename = 'decisionhub-analytics-report.csv';
  try {
    const res = await exportAnalyticsOverviewCsv(filters);
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    return { source: 'server' };
  } catch {
    const csvText = buildOverviewCsvText(overview, filters);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    return { source: 'client' };
  }
};

export const downloadDecisionCsv = async (detail) => {
  const filename = `decision-${detail.decisionId}-analytics-report.csv`;
  try {
    const res = await exportDecisionAnalyticsCsv(detail.decisionId);
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    return { source: 'server' };
  } catch {
    const csvText = buildDecisionCsvText(detail);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, filename);
    return { source: 'client' };
  }
};

/* -------------------------------------------------------------------------- */
/* Zero-dependency PDF 1.4 Report Builder (A4 595 x 842 pt, Helvetica fonts)  */
/* -------------------------------------------------------------------------- */

const sanitizePdfText = (value) =>
  String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();

const wrapTextLines = (text, maxChars) => {
  const clean = String(text ?? '').replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines = [];
  let current = '';
  words.forEach((word) => {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  return lines;
};

class PdfDocumentBuilder {
  constructor() {
    this.pageWidth = 595;
    this.pageHeight = 842;
    this.marginX = 42;
    this.pages = [];
    this.commands = [];
    this.y = 780;
    this.startPage(true);
  }

  startPage(isFirst = false) {
    if (this.commands.length > 0) {
      this.pages.push(this.commands.join('\n'));
    }
    this.commands = [];
    if (isFirst) {
      // Dark header banner
      this.drawRect(0, 760, this.pageWidth, 82, [0.07, 0.09, 0.12]);
      // Amber accent stripe
      this.drawRect(0, 756, this.pageWidth, 4, [0.98, 0.75, 0.14]);
      this.y = 730;
    } else {
      this.drawRect(0, 836, this.pageWidth, 6, [0.98, 0.75, 0.14]);
      this.y = 796;
    }
  }

  ensureSpace(requiredHeight) {
    if (this.y - requiredHeight < 52) {
      this.startPage(false);
    }
  }

  drawRect(x, y, width, height, rgb) {
    this.commands.push(
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`,
      `${x.toFixed(1)} ${y.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)} re f`
    );
  }

  drawLine(x1, y1, x2, y2, rgb = [0.85, 0.88, 0.92]) {
    this.commands.push(
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG`,
      '0.8 w',
      `${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`
    );
  }

  drawText(x, y, text, { size = 10, bold = false, rgb = [0.1, 0.12, 0.18] } = {}) {
    const font = bold ? '/F2' : '/F1';
    this.commands.push(
      'BT',
      `${font} ${size} Tf`,
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`,
      `${x.toFixed(1)} ${y.toFixed(1)} Td`,
      `(${sanitizePdfText(text)}) Tj`,
      'ET'
    );
  }

  addBannerTitle(title, subtitle) {
    this.drawText(this.marginX, 804, title, { size: 18, bold: true, rgb: [1, 1, 1] });
    this.drawText(this.marginX, 780, subtitle, { size: 9.5, bold: false, rgb: [0.98, 0.8, 0.25] });
  }

  addSectionHeading(label) {
    this.ensureSpace(34);
    this.y -= 8;
    this.drawText(this.marginX, this.y, label, { size: 12, bold: true, rgb: [0.06, 0.09, 0.16] });
    this.y -= 6;
    this.drawLine(this.marginX, this.y, this.pageWidth - this.marginX, this.y, [0.88, 0.9, 0.94]);
    this.y -= 16;
  }

  addKpiGrid(items) {
    this.ensureSpace(64);
    const gap = 10;
    const cols = items.length;
    const boxW = (this.pageWidth - this.marginX * 2 - gap * (cols - 1)) / cols;
    const boxH = 50;
    const boxY = this.y - boxH + 10;

    items.forEach((item, idx) => {
      const boxX = this.marginX + idx * (boxW + gap);
      this.drawRect(boxX, boxY, boxW, boxH, [0.95, 0.97, 0.99]);
      this.drawText(boxX + 10, boxY + 33, item.label, { size: 8, bold: true, rgb: [0.38, 0.44, 0.54] });
      this.drawText(boxX + 10, boxY + 13, item.value, { size: 14, bold: true, rgb: [0.06, 0.09, 0.16] });
    });

    this.y = boxY - 14;
  }

  addParagraph(text, { size = 9.5, bold = false, rgb = [0.25, 0.3, 0.38], maxChars = 90 } = {}) {
    const lines = wrapTextLines(text, maxChars);
    lines.forEach((line) => {
      this.ensureSpace(16);
      this.drawText(this.marginX, this.y, line, { size, bold, rgb });
      this.y -= 14;
    });
  }

  addProgressBarRow(label, rightText, percentage, barRgb = [0.92, 0.65, 0.08]) {
    this.ensureSpace(32);
    this.drawText(this.marginX, this.y, label, { size: 9.5, bold: true, rgb: [0.1, 0.14, 0.2] });
    const rightX = this.pageWidth - this.marginX - Math.min(220, rightText.length * 5.2);
    this.drawText(rightX, this.y, rightText, { size: 9, bold: false, rgb: [0.35, 0.4, 0.5] });
    this.y -= 10;

    const fullW = this.pageWidth - this.marginX * 2;
    const clampedPct = Math.max(0, Math.min(100, Number(percentage) || 0));
    this.drawRect(this.marginX, this.y, fullW, 6, [0.9, 0.92, 0.95]);
    if (clampedPct > 0) {
      this.drawRect(this.marginX, this.y, (fullW * clampedPct) / 100, 6, barRgb);
    }
    this.y -= 18;
  }

  buildBlob() {
    if (this.commands.length > 0) {
      this.pages.push(this.commands.join('\n'));
      this.commands = [];
    }

    const totalPages = this.pages.length;
    const objects = [];
    const addObject = (body) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObject('');
    const pagesId = addObject('');
    const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

    const pageObjectIds = [];
    this.pages.forEach((streamContent, idx) => {
      const footer = [
        '0.88 0.90 0.94 RG 0.6 w 42 36 m 553 36 l S',
        'BT /F1 8 Tf 0.45 0.50 0.58 rg 42 22 Td (Generated by DecisionHub Analytics & Reporting System) Tj ET',
        `BT /F1 8 Tf 0.45 0.50 0.58 rg 500 22 Td (Page ${idx + 1} of ${totalPages}) Tj ET`,
      ].join('\n');
      const fullStream = `${streamContent}\n${footer}`;
      const contentId = addObject(`<< /Length ${fullStream.length} >>\nstream\n${fullStream}\nendstream`);
      const pageId = addObject(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.pageWidth} ${this.pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageObjectIds.push(pageId);
    });

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((objBody, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${objBody}\nendobj\n`;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }
}

export const downloadOverviewPdf = (overview, filters = {}) => {
  const doc = new PdfDocumentBuilder();
  const generated = new Date().toLocaleString();
  doc.addBannerTitle(
    'DecisionHub - Analytics Executive Summary',
    `Generated: ${generated} | Range: ${filters.range || '7d'} | Category: ${filters.category || 'All'} | Status: ${filters.status || 'ALL'}`
  );

  doc.addSectionHeading('1. Platform Performance KPIs');
  doc.addKpiGrid([
    { label: 'TOTAL DECISIONS', value: String(overview.totalDecisions ?? 0) },
    { label: 'TOTAL VOTES CAST', value: String(overview.totalVotes ?? 0) },
    { label: 'PARTICIPATION RATE', value: `${overview.participationRate ?? 0}%` },
    { label: 'AVG CONSENSUS', value: `${overview.averageConsensusScore ?? 0}%` },
  ]);

  doc.addSectionHeading('2. Category Engagement Distribution');
  (overview.categoryBreakdown || []).forEach((cat) => {
    doc.addProgressBarRow(
      cat.category,
      `${cat.decisionCount} decisions | ${cat.voteCount} votes (${cat.percentage}%)`,
      cat.percentage,
      [0.23, 0.51, 0.96]
    );
  });

  if (overview.consensusDistribution?.length) {
    doc.addSectionHeading('3. Consensus Health Breakdown');
    overview.consensusDistribution.forEach((item) => {
      doc.addProgressBarRow(
        item.rating,
        `${item.count} decisions (${item.percentage}%)`,
        item.percentage,
        [0.06, 0.72, 0.5]
      );
    });
  }

  doc.addSectionHeading('4. Top Active Decisions Leaderboard');
  const topList = overview.topDecisions || [];
  if (topList.length === 0) {
    doc.addParagraph('No decisions matched the selected filters.');
  } else {
    topList.forEach((dec, idx) => {
      const shortTitle =
        dec.title && dec.title.length > 56 ? `${dec.title.slice(0, 53)}...` : dec.title;
      doc.addProgressBarRow(
        `#${idx + 1} ${shortTitle}`,
        `${dec.category || 'General'} | ${dec.totalVotes} votes | ${dec.consensusScore ?? 0}% (${dec.consensusRating || 'Calculated'})`,
        dec.consensusScore ?? 0
      );
    });
  }

  triggerBlobDownload(doc.buildBlob(), 'decisionhub-analytics-summary.pdf');
};

export const downloadDecisionPdf = (detail) => {
  const doc = new PdfDocumentBuilder();
  doc.addBannerTitle(
    'DecisionHub - Decision Analytics Report',
    `Decision #${detail.decisionId} | Category: ${detail.category || 'General'} | Status: ${detail.status || 'ACTIVE'} | Mode: ${detail.choiceType || 'SINGLE'}`
  );

  doc.addSectionHeading('1. Decision Overview');
  doc.addParagraph(detail.title || 'Untitled Decision', { size: 12, bold: true, rgb: [0.06, 0.09, 0.16], maxChars: 75 });
  if (detail.description) {
    doc.addParagraph(detail.description, { size: 9.5, rgb: [0.3, 0.36, 0.45], maxChars: 92 });
  }
  doc.y -= 6;

  doc.addKpiGrid([
    { label: 'TOTAL VOTES', value: String(detail.totalVotes ?? 0) },
    { label: 'UNIQUE VOTERS', value: String(detail.uniqueVoters ?? 0) },
    { label: 'CONSENSUS SCORE', value: `${detail.consensusScore ?? 0}%` },
    { label: 'RATING', value: detail.consensusRating || 'N/A' },
  ]);

  doc.addParagraph(
    'Consensus Formula: ((Max Option Share - 1/N) / (1 - 1/N)) * 100. 0% = even split tie; 100% = unanimous agreement.',
    { size: 8.5, rgb: [0.4, 0.45, 0.55], maxChars: 98 }
  );

  doc.addSectionHeading('2. Option Vote Distribution');
  (detail.optionsBreakdown || []).forEach((opt) => {
    doc.addProgressBarRow(
      opt.optionText,
      `${opt.voteCount} votes (${opt.percentage}%)`,
      opt.percentage
    );
  });

  if (detail.dailyTrends?.length) {
    doc.addSectionHeading('3. Daily Voting Velocity Trend');
    const maxTrend = Math.max(...detail.dailyTrends.map((t) => t.voteCount || 0), 1);
    detail.dailyTrends.slice(-14).forEach((t) => {
      doc.addProgressBarRow(
        t.date,
        `${t.voteCount} votes`,
        (t.voteCount / maxTrend) * 100,
        [0.08, 0.65, 0.62]
      );
    });
  }

  triggerBlobDownload(doc.buildBlob(), `decision-${detail.decisionId}-summary.pdf`);
};
