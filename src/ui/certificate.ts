import { PlayerAppearance } from '../game/types';
import { drawReunionHug } from '../game/characterRenderer';

export function downloadReunionCertificate(
  girl: PlayerAppearance,
  boy: PlayerAppearance,
  completedCount: number
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Dreamy dawn gradient background
  const bg = ctx.createLinearGradient(0, 0, 960, 640);
  bg.addColorStop(0, '#ffe5ec');
  bg.addColorStop(0.5, '#fff8f0');
  bg.addColorStop(1, '#dceefb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 640);

  // Decorative border
  ctx.strokeStyle = '#ff8fab';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(24, 24, 912, 592, 32);
  ctx.stroke();

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(40, 40, 880, 560, 24);
  ctx.stroke();

  // Scattered soft hearts
  ctx.fillStyle = 'rgba(255, 107, 157, 0.22)';
  for (let i = 0; i < 18; i++) {
    const hx = 70 + ((i * 137) % 820);
    const hy = 70 + ((i * 97) % 500);
    ctx.font = `${18 + (i % 3) * 8}px sans-serif`;
    ctx.fillText('❤', hx, hy);
  }

  // Heading
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d6336c';
  ctx.font = '800 42px "Nunito", "Segoe UI", sans-serif';
  ctx.fillText('Kavuşma Sertifikası', 480, 112);

  ctx.fillStyle = '#6d597a';
  ctx.font = '700 22px "Nunito", "Segoe UI", sans-serif';
  ctx.fillText(`${girl.name}  &  ${boy.name}`, 480, 156);

  // Draw hugging couple scaled 3.2x in center
  ctx.save();
  ctx.translate(480, 340);
  ctx.scale(3.2, 3.2);
  drawReunionHug(ctx, 0, 17, 1.0, girl, boy);
  ctx.restore();

  // Quote
  ctx.fillStyle = '#3d2c3e';
  ctx.font = 'italic 700 22px "Nunito", "Segoe UI", sans-serif';
  ctx.fillText('“Bütün zorlukları birlikte aştık; artık birbirimizin evindeyiz.”', 480, 482);

  const dateStr = new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  ctx.fillStyle = '#7a647b';
  ctx.font = '700 17px "Nunito", "Segoe UI", sans-serif';
  ctx.fillText(`BİRTANEMM HERŞEYİMMM • ${completedCount}/20 Bölüm Tamamlandı • ${dateStr}`, 480, 545);

  const link = document.createElement('a');
  link.download = `kavusma-sertifikasi-${girl.name}-${boy.name}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
