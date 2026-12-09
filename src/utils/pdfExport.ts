import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TPS_IDS } from '../data/candidates';
import type { AggregatedStats, TpsId } from '../types/realCount';
import { formatVoteNumber } from './calculations';
import {
  buildOverallReportData,
  buildTpsReportData,
  canDownloadOverallPdf,
  canDownloadTpsPdf,
} from './pdfReportData';

const NAVY: [number, number, number] = [15, 33, 64];
const CRIMSON: [number, number, number] = [200, 16, 46];
const SLATE_TEXT: [number, number, number] = [71, 85, 105];
const BORDER_LIGHT: [number, number, number] = [226, 232, 240];
const ROW_ALT: [number, number, number] = [248, 250, 252];
const EMERALD: [number, number, number] = [21, 128, 61];

function triggerPdfDownload(doc: jsPDF, filename: string): void {
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);
}

function drawDocumentHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  statusLabel: string,
  exportedAt: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Formal crimson top rule + navy banner
  doc.setFillColor(...CRIMSON);
  doc.rect(0, 0, pageWidth, 3.5, 'F');

  doc.setFillColor(...NAVY);
  doc.rect(0, 3.5, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text(subtitle, 14, 21.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(134, 239, 172);
  doc.text(statusLabel, 14, 27.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Dicetak: ${exportedAt}`, pageWidth - 14, 27.5, { align: 'right' });

  return 38;
}

function drawFooters(doc: jsPDF, footerLeft: string): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(footerLeft, 14, pageHeight - 8);
    doc.text(`Halaman ${i} dari ${pageCount}`, pageWidth - 14, pageHeight - 8, {
      align: 'right',
    });
  }
}

function getLastAutoTableY(doc: jsPDF, fallbackY: number): number {
  const extended = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return extended.lastAutoTable?.finalY ?? fallbackY;
}

/**
 * Mengunduh PDF ringkasan resmi untuk satu TPS yang telah dinyatakan selesai.
 */
export function downloadTpsSummaryPdf(
  stats: AggregatedStats,
  tpsId: TpsId
): void {
  if (!canDownloadTpsPdf(stats, tpsId)) {
    throw new Error(
      `TPS ${tpsId} belum ditandai selesai. Finalisasi TPS terlebih dahulu sebelum mengunduh PDF.`
    );
  }

  const data = buildTpsReportData(stats, tpsId);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = drawDocumentHeader(
    doc,
    data.title,
    data.subtitle,
    data.statusLabel,
    data.exportedAtFormatted
  );

  // KPI Summary Boxes (3 columns: Total Surat Suara, Suara Sah, Suara Tidak Sah)
  const boxGap = 4;
  const boxWidth = (pageWidth - 28 - boxGap * 2) / 3;
  const boxes = [
    {
      label: `Total Surat Suara ${data.tpsLabel}`,
      value: formatVoteNumber(data.totalBallots),
      sub: `Update: ${data.updatedAtFormatted}`,
    },
    {
      label: 'Jumlah Suara Sah',
      value: formatVoteNumber(data.validVotes),
      sub: `${data.validShareFormatted} dari surat suara`,
    },
    {
      label: 'Suara Tidak Sah',
      value: formatVoteNumber(data.invalidVotes),
      sub: `${data.invalidShareFormatted} rusak / blangko`,
    },
  ];

  boxes.forEach((box, idx) => {
    const x = 14 + idx * (boxWidth + boxGap);
    doc.setFillColor(...ROW_ALT);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.roundedRect(x, y, boxWidth, 21, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(box.label, x + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...NAVY);
    doc.text(box.value, x + 3.5, y + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(box.sub, x + 3.5, y + 18.5);
  });

  y += 28;

  // Section heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(`Perolehan Suara Kandidat — ${data.tpsLabel}`, 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Peringkat', 'No. Urut', 'Nama Kandidat', 'Perolehan Suara', '% Suara Sah']],
    body: [
      ...data.candidates.map((row) => [
        `#${row.rank}`,
        row.numberLabel,
        row.name,
        row.votesFormatted,
        row.percentageFormatted,
      ]),
      ['', '', 'Jumlah Suara Sah', formatVoteNumber(data.validVotes), data.validVotes > 0 ? '100,0%' : '0,0%'],
      ['', '', 'Suara Tidak Sah', formatVoteNumber(data.invalidVotes), '—'],
      ['', '', `Total Surat Suara ${data.tpsLabel}`, formatVoteNumber(data.totalBallots), '—'],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [15, 23, 42],
      lineColor: BORDER_LIGHT,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 22 },
      2: { halign: 'left', fontStyle: 'bold' },
      3: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    didParseCell(hookData) {
      if (hookData.section === 'body') {
        if (hookData.row.index === 0 && data.candidates[0]?.votes > 0) {
          hookData.cell.styles.fillColor = [254, 242, 243];
        }
        if (hookData.row.index >= data.candidates.length) {
          hookData.cell.styles.fillColor = ROW_ALT;
          hookData.cell.styles.fontStyle = 'bold';
        }
        if (hookData.row.index === data.candidates.length + 2) {
          hookData.cell.styles.fillColor = [241, 245, 249];
          hookData.cell.styles.textColor = NAVY;
        }
      }
    },
  });

  // Visual horizontal bar summary
  let barY = getLastAutoTableY(doc, y + 60) + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(`Grafik Ringkas Perolehan ${data.tpsLabel}`, 14, barY);
  barY += 6;

  const maxVotes = Math.max(1, ...data.candidates.map((c) => c.votes));
  const barTrackX = 72;
  const barTrackW = pageWidth - barTrackX - 42;

  for (const row of data.candidates) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY);
    doc.text(`${row.numberLabel}  ${row.name}`, 14, barY + 3.5);

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(barTrackX, barY, barTrackW, 4.8, 1, 1, 'F');

    const ratio = data.validVotes > 0 ? Math.max(0.015, row.votes / maxVotes) : 0;
    if (ratio > 0) {
      const fill = row.rank === 1 && row.votes > 0 ? CRIMSON : NAVY;
      doc.setFillColor(...fill);
      doc.roundedRect(barTrackX, barY, barTrackW * ratio, 4.8, 1, 1, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(
      `${row.votesFormatted} (${row.percentageFormatted})`,
      pageWidth - 14,
      barY + 3.5,
      { align: 'right' }
    );
    barY += 8.5;
  }

  // Formal sign-off block for TPS operator / witness
  const sigY = Math.max(barY + 14, 226);
  doc.setDrawColor(...BORDER_LIGHT);
  doc.setLineWidth(0.3);
  doc.line(14, sigY - 6, pageWidth - 14, sigY - 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(
    `Dokumen ini merupakan ringkasan resmi hasil perhitungan suara ${data.tpsLabel} yang telah difinalisasi.`,
    14,
    sigY
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text(`Timses / Saksi ${data.tpsLabel}`, 38, sigY + 11, { align: 'center' });
  doc.text('Koordinator Real Count', pageWidth - 44, sigY + 11, {
    align: 'center',
  });

  doc.setDrawColor(148, 163, 184);
  doc.line(18, sigY + 31, 58, sigY + 31);
  doc.line(pageWidth - 64, sigY + 31, pageWidth - 24, sigY + 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('( _______________________ )', 38, sigY + 35, { align: 'center' });
  doc.text('( _______________________ )', pageWidth - 44, sigY + 35, {
    align: 'center',
  });

  drawFooters(doc, `Real Count Bolone Mas Iwan · Ringkasan Resmi ${data.tpsLabel}`);
  triggerPdfDownload(doc, data.filename);
}

/**
 * Mengunduh PDF rekapitulasi lengkap keseluruhan (TPS 1 sampai TPS 5 + hasil akhir)
 * setelah seluruh 5 TPS dinyatakan selesai.
 */
export function downloadOverallSummaryPdf(stats: AggregatedStats): void {
  if (!canDownloadOverallPdf(stats)) {
    throw new Error(
      `Rekapitulasi belum selesai (${stats.completedTpsCount} dari ${stats.totalTpsCount} TPS selesai). Unduh PDF keseluruhan tersedia setelah seluruh 5 TPS selesai.`
    );
  }

  const data = buildOverallReportData(stats);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = drawDocumentHeader(
    doc,
    data.title,
    data.subtitle,
    data.statusLabel,
    data.exportedAtFormatted
  );

  // 4-column KPI summary strip (Total Suara Masuk, Total DPT 5.230, Suara Sah, Suara Tidak Sah)
  const gap = 3;
  const colW = (pageWidth - 28 - gap * 3) / 4;
  const kpis = [
    {
      label: 'Total Suara Masuk',
      value: formatVoteNumber(data.totalBallots),
      sub: 'Seluruh TPS 1 - 5',
    },
    {
      label: 'Total DPT & Partisipasi',
      value: formatVoteNumber(data.totalDpt),
      sub: `${data.turnoutPercentageFormatted} masuk (Sisa ${formatVoteNumber(data.remainingDpt)})`,
    },
    {
      label: 'Total Suara Sah',
      value: formatVoteNumber(data.totalValidVotes),
      sub: `${data.validShareFormatted} dari surat suara`,
    },
    {
      label: 'Suara Tidak Sah',
      value: formatVoteNumber(data.totalInvalidVotes),
      sub: `${data.invalidShareFormatted} rusak / blangko`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (colW + gap);
    doc.setFillColor(...ROW_ALT);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.roundedRect(x, y, colW, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(kpi.label, x + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...NAVY);
    doc.text(kpi.value, x + 3, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(kpi.sub, x + 3, y + 17.5);
  });

  y += 26;

  // Section 1: Ranked Overall Results
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('1. Peringkat & Hasil Akhir Perolehan Suara (Keseluruhan)', 14, y);
  y += 3.5;

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Peringkat', 'No. Urut', 'Nama Kandidat', 'Total Suara', '% Suara Sah']],
    body: data.candidates.map((row) => [
      `#${row.rank}`,
      row.numberLabel,
      row.name,
      row.votesFormatted,
      row.percentageFormatted,
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: BORDER_LIGHT,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'left', fontStyle: 'bold' },
      3: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
    },
    didParseCell(hookData) {
      if (
        hookData.section === 'body' &&
        hookData.row.index === 0 &&
        data.candidates[0]?.totalVotes > 0
      ) {
        hookData.cell.styles.fillColor = [254, 242, 243];
      }
    },
  });

  // Section 2: Full Matrix Breakdown TPS 1 - TPS 5
  y = getLastAutoTableY(doc, y + 48) + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('2. Tabel Rekapitulasi Rinci Per TPS (TPS 1 – TPS 5)', 14, y);
  y += 3.5;

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [
      ['Kandidat', 'TPS 1', 'TPS 2', 'TPS 3', 'TPS 4', 'TPS 5', 'Total', '% Sah'],
    ],
    body: [
      ...stats.candidates.map((row) => [
        `${row.candidate.numberLabel}  ${row.candidate.name}`,
        ...TPS_IDS.map((id) => formatVoteNumber(row.perTps[id])),
        formatVoteNumber(row.totalVotes),
        `${row.percentageOfValid.toFixed(1).replace('.', ',')}%`,
      ]),
      [
        'Jumlah Suara Sah',
        ...data.tpsSummaries.map((t) => formatVoteNumber(t.validVotes)),
        formatVoteNumber(data.totalValidVotes),
        data.totalValidVotes > 0 ? '100,0%' : '0,0%',
      ],
      [
        'Suara Tidak Sah',
        ...data.tpsSummaries.map((t) => formatVoteNumber(t.invalidVotes)),
        formatVoteNumber(data.totalInvalidVotes),
        '—',
      ],
      [
        'Total Surat Suara',
        ...data.tpsSummaries.map((t) => formatVoteNumber(t.totalBallots)),
        formatVoteNumber(data.totalBallots),
        '—',
      ],
      [
        'Status TPS',
        ...data.tpsSummaries.map((t) => (t.isFinalized ? 'Selesai' : 'Proses')),
        `${data.completedTpsCount}/${data.totalTpsCount}`,
        'FINAL',
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [15, 23, 42],
      lineColor: BORDER_LIGHT,
    },
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold', cellWidth: 50 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
    didParseCell(hookData) {
      if (hookData.section === 'body') {
        if (hookData.row.index >= stats.candidates.length) {
          hookData.cell.styles.fillColor = ROW_ALT;
          hookData.cell.styles.fontStyle = 'bold';
        }
        if (hookData.row.index === stats.candidates.length + 3) {
          hookData.cell.styles.textColor = EMERALD;
        }
      }
    },
  });

  // Page 2: Dedicated Per-TPS Summaries (TPS 1 through TPS 5)
  doc.addPage();
  let p2Y = drawDocumentHeader(
    doc,
    'RINCIAN HASIL MASING-MASING TPS',
    'Lampiran Ringkasan Perolehan Suara TPS 1 sampai TPS 5',
    data.statusLabel,
    data.exportedAtFormatted
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('3. Ringkasan Perolehan Tiap TPS (TPS 1 – TPS 5)', 14, p2Y);
  p2Y += 4;

  autoTable(doc, {
    startY: p2Y,
    margin: { left: 14, right: 14 },
    head: [
      [
        'Lokasi TPS',
        'Kandidat Teratas di TPS',
        'Suara Sah',
        'Tidak Sah',
        'Total Suara',
        'Status',
        'Waktu Finalisasi',
      ],
    ],
    body: data.tpsDetails.map((tps) => {
      const top = tps.candidates[0];
      const topLabel =
        top && top.votes > 0
          ? `${top.numberLabel} ${top.name} (${top.votesFormatted})`
          : '—';
      return [
        tps.tpsLabel,
        topLabel,
        formatVoteNumber(tps.validVotes),
        formatVoteNumber(tps.invalidVotes),
        formatVoteNumber(tps.totalBallots),
        'Selesai',
        tps.updatedAtFormatted,
      ];
    }),
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [15, 23, 42],
      lineColor: BORDER_LIGHT,
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 18 },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 18 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
      5: { halign: 'center', fontStyle: 'bold', textColor: EMERALD, cellWidth: 18 },
      6: { cellWidth: 34 },
    },
  });

  // Visual overall bar chart on page 2
  let chartY = getLastAutoTableY(doc, p2Y + 60) + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('4. Visualisasi Perbandingan Akhir Perolehan Suara', 14, chartY);
  chartY += 7;

  const maxOverall = Math.max(1, ...data.candidates.map((c) => c.totalVotes));
  const barX = 72;
  const barW = pageWidth - barX - 42;

  for (const row of data.candidates) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY);
    doc.text(`#${row.rank}  ${row.numberLabel} ${row.name}`, 14, chartY + 3.8);

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(barX, chartY, barW, 5.2, 1, 1, 'F');

    const ratio =
      data.totalValidVotes > 0 ? Math.max(0.015, row.totalVotes / maxOverall) : 0;
    if (ratio > 0) {
      const fill = row.rank === 1 && row.totalVotes > 0 ? CRIMSON : NAVY;
      doc.setFillColor(...fill);
      doc.roundedRect(barX, chartY, barW * ratio, 5.2, 1, 1, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(
      `${row.votesFormatted} (${row.percentageFormatted})`,
      pageWidth - 14,
      chartY + 3.8,
      { align: 'right' }
    );
    chartY += 9.5;
  }

  // Official sign-off footer block
  const signY = Math.max(chartY + 14, 224);
  doc.setDrawColor(...BORDER_LIGHT);
  doc.line(14, signY - 6, pageWidth - 14, signY - 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(
    `Ringkasan rekapitulasi resmi keseluruhan Real Count (TPS 1 – TPS 5) dengan Total DPT ${formatVoteNumber(data.totalDpt)} pemilih.`,
    14,
    signY
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('Ketua / Koordinator Real Count', 45, signY + 11, { align: 'center' });
  doc.text('Saksi / Pengawas Rekapitulasi', pageWidth - 45, signY + 11, {
    align: 'center',
  });

  doc.setDrawColor(148, 163, 184);
  doc.line(22, signY + 31, 68, signY + 31);
  doc.line(pageWidth - 68, signY + 31, pageWidth - 22, signY + 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('( ___________________________ )', 45, signY + 35, { align: 'center' });
  doc.text('( ___________________________ )', pageWidth - 45, signY + 35, {
    align: 'center',
  });

  drawFooters(
    doc,
    'Real Count Bolone Mas Iwan · Rekapitulasi Resmi Keseluruhan (TPS 1 – TPS 5)'
  );
  triggerPdfDownload(doc, data.filename);
}
