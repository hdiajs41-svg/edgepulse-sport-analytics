import { BetSlipLeg } from '../types/sports';

/**
 * Generates a crisp, high-DPI Dark Mode PNG card of the current Bet-Slip / Parlay
 * using the browser Canvas API and triggers an immediate file download.
 */
export function downloadSlipAsPng(params: {
  legs: BetSlipLeg[];
  stakeUnits: number;
  combinedBookieOdds: number;
  combinedFairOdds: number;
  evPct: number;
}): void {
  const { legs, stakeUnits, combinedBookieOdds, combinedFairOdds, evPct } = params;
  if (legs.length === 0) return;

  const scale = 2;
  const width = 680;
  const headerH = 105;
  const legRowH = 74;
  const summaryH = 150;
  const footerH = 54;
  const height = headerH + legs.length * legRowH + summaryH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#090B10';
  ctx.fillRect(0, 0, width, height);

  // Outer Card Border
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Header Accent Bar
  const grad = ctx.createLinearGradient(12, 12, width - 12, 12);
  grad.addColorStop(0, '#3B82F6');
  grad.addColorStop(0.5, '#00FF87');
  grad.addColorStop(1, '#F97316');
  ctx.fillStyle = grad;
  ctx.fillRect(13, 13, width - 26, 5);

  // Brand Title
  ctx.font = '800 24px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Edge', 34, 56);
  ctx.fillStyle = '#00FF87';
  ctx.fillText('Pulse', 94, 56);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('PRO ANALYTICS · KOMBI-SCHEIN', 168, 55);

  // Date
  const dateLabel = new Intl.DateTimeFormat('de-DE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillText(`${dateLabel} MEZ`, width - 34, 55);
  ctx.textAlign = 'left';

  // Subtitle line
  ctx.fillStyle = '#475569';
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${legs.length} ${legs.length === 1 ? 'Auswahl' : 'Auswahlen'} · Mathematische Modell-Analyse`,
    34,
    82
  );

  // Legs
  let y = headerH;
  legs.forEach((leg, idx) => {
    // Leg card box
    ctx.fillStyle = '#111520';
    ctx.fillRect(28, y, width - 56, legRowH - 10);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.strokeRect(28, y, width - 56, legRowH - 10);

    // Sport pill strip
    ctx.fillStyle = leg.sport === 'football' ? '#3B82F6' : '#F97316';
    ctx.fillRect(28, y, 4, legRowH - 10);

    // Selection text
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.fillText(`${idx + 1}. ${leg.selectionLabel}`, 44, y + 25);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.fillText(`${leg.matchTitle}  ·  ${leg.marketType}`, 44, y + 46);

    // Odds on right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 16px JetBrains Mono, monospace';
    ctx.fillText(leg.bookieOdds.toFixed(2).replace('.', ','), width - 44, y + 26);

    ctx.fillStyle = '#00FF87';
    ctx.font = '500 11px JetBrains Mono, monospace';
    ctx.fillText(
      `Fair ${leg.fairOdds.toFixed(2).replace('.', ',')} (${Math.round(leg.modelProb * 100)}%)`,
      width - 44,
      y + 46
    );
    ctx.textAlign = 'left';

    y += legRowH;
  });

  // Summary Box
  y += 6;
  ctx.fillStyle = '#0D121D';
  ctx.fillRect(28, y, width - 56, summaryH - 18);
  ctx.strokeStyle = evPct > 0 ? 'rgba(0, 255, 135, 0.45)' : '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, y, width - 56, summaryH - 18);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('GESAMTQUOTE', 46, y + 32);
  ctx.fillText('FAIRE MODELL-QUOTE', 210, y + 32);
  ctx.fillText('EXPECTED VALUE', 400, y + 32);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 22px JetBrains Mono, monospace';
  ctx.fillText(combinedBookieOdds.toFixed(2).replace('.', ','), 46, y + 62);

  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(combinedFairOdds.toFixed(2).replace('.', ','), 210, y + 62);

  ctx.fillStyle = evPct >= 0 ? '#00FF87' : '#FB7185';
  ctx.fillText(`${evPct >= 0 ? '+' : ''}${evPct.toFixed(1)}% EV`, 400, y + 62);

  // Stake & Return
  const payout = stakeUnits * combinedBookieOdds;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 13px Inter, system-ui, sans-serif';
  ctx.fillText(
    `Virtueller Einsatz: ${stakeUnits.toFixed(1)} Units   →   Möglicher Rückfluss: ${payout.toFixed(2)} Units`,
    46,
    y + 102
  );

  // Disclaimer Footer
  const fy = height - 30;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 10.5px Inter, system-ui, sans-serif';
  ctx.fillText(
    '18+ · Rein mathematische Schätzung ohne Gewähr · Keine Wettberatung · edgepulse-sport-analytics.vercel.app',
    34,
    fy
  );

  const link = document.createElement('a');
  link.download = `edgepulse-schein-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
