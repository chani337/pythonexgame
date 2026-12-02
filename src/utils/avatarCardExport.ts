import { ITEM_BY_ID, sanitizePublicEquipped } from './petWardrobe';
import type { EquippedWardrobe, HatFitMode } from './petWardrobe';

const AVATAR_BASE = `${import.meta.env.BASE_URL}avatar/v2`;

const BG_PALETTE: Record<string, [string, string, boolean]> = {
  bg_cream: ['#fcfbf7', '#f1ece0', false],
  bg_sky: ['#cdeaff', '#e4f7df', false],
  bg_sakura: ['#ffe4ee', '#fce1ea', false],
  bg_mint_room: ['#d8f5ec', '#cdeee2', false],
  bg_galaxy: ['#3f4fa8', '#171c3d', true],
};

function buildLayerPaths(equipped: EquippedWardrobe): string[] {
  const hatItem = ITEM_BY_ID.get(equipped.hat);
  const fitMode: HatFitMode = hatItem?.hatFitMode ?? 'none';
  const layers: string[] = [];

  if (fitMode !== 'full_hood') {
    layers.push(`hair_back/${equipped.hair}.webp`);
  }
  layers.push('base/mannequin.webp');

  if (equipped.expr !== 'expr_smile') {
    layers.push(`expr/${equipped.expr}.webp`);
  }
  if (equipped.face !== 'face_none') {
    layers.push(`face/${equipped.face}.webp`);
  }

  const isBoot =
    equipped.shoes === 'shoe_rainboots_yellow' || equipped.shoes === 'shoe_cyber_kicks';
  const wideCuffPants =
    equipped.bottom === 'bot_denim_jeans' || equipped.bottom === 'bot_cargo_khaki';

  if (equipped.bottom === 'bot_overalls') {
    layers.push(
      `shoes/${equipped.shoes}.webp`,
      `tops/${equipped.top}.webp`,
      `bottoms/${equipped.bottom}.webp`,
    );
  } else if (isBoot && !wideCuffPants) {
    layers.push(
      `bottoms/${equipped.bottom}.webp`,
      `shoes/${equipped.shoes}.webp`,
      `tops/${equipped.top}.webp`,
    );
  } else {
    layers.push(
      `shoes/${equipped.shoes}.webp`,
      `bottoms/${equipped.bottom}.webp`,
      `tops/${equipped.top}.webp`,
    );
  }

  if (fitMode === 'full_hood') {
    layers.push(`hair_hood/${equipped.hair}.webp`);
  } else if (fitMode === 'cap_brim') {
    layers.push(`hair_hat/${equipped.hair}.webp`);
  } else {
    layers.push(`hair_front/${equipped.hair}.webp`);
  }

  if (equipped.hat !== 'hat_none') {
    layers.push(`hats/${equipped.hat}.webp`);
  }
  if (equipped.hand !== 'hand_none') {
    layers.push(`hands/${equipped.hand}.webp`);
  }

  return layers;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export interface AvatarCardExportOptions {
  equipped: EquippedWardrobe;
  petName: string;
  ownerName: string;
  level: number;
  solvedCount: number;
  elementLabel: string;
}

/**
 * Renders a crisp 640x800 collectible PyQuests Character Card PNG and triggers browser download.
 */
export async function exportAvatarCardPng(opts: AvatarCardExportOptions): Promise<void> {
  const safe = sanitizePublicEquipped(opts.equipped);
  const W = 640;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer white card frame
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // Header bar
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(28, 28, W - 56, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('PYQUESTS CODING AVATAR', 48, 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd43b';
  ctx.font = '800 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`Lv.${opts.level}`, W - 48, 56);
  ctx.textAlign = 'left';

  // Studio stage box (x=40..600, y=100..624 -> 560x524)
  const sx = 40;
  const sy = 100;
  const sw = W - 80;
  const sh = 524;
  const [cTop, cBot, isDarkBg] = BG_PALETTE[safe.bg] ?? BG_PALETTE.bg_cream;
  const grad = ctx.createLinearGradient(0, sy, 0, sy + sh);
  grad.addColorStop(0, cTop);
  grad.addColorStop(1, cBot);
  ctx.fillStyle = grad;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(sx, sy, sw, sh);

  // Ground shadow inside stage
  ctx.save();
  ctx.fillStyle = isDarkBg ? 'rgba(0, 0, 0, 0.35)' : 'rgba(70, 44, 34, 0.13)';
  ctx.beginPath();
  ctx.ellipse(W / 2, sy + sh - 46, 98, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw 380x440 sprite layers scaled 1.12x -> 426x493 centered inside stage
  const dw = 426;
  const dh = 493;
  const dx = Math.round((W - dw) / 2);
  const dy = sy + sh - dh - 14;

  const paths = buildLayerPaths(safe);
  const imgs = await Promise.all(paths.map((rel) => loadImage(`${AVATAR_BASE}/${rel}`)));
  for (const img of imgs) {
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // Bottom nameplate & stats
  ctx.fillStyle = '#1a1a1a';
  ctx.font = '800 30px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
  ctx.fillText(opts.petName, 44, 668);

  ctx.fillStyle = '#57606a';
  ctx.font = '700 17px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
  ctx.fillText(`${opts.ownerName} · ${opts.elementLabel} · 해결 ${opts.solvedCount}문제`, 44, 706);

  // Equipped outfit summary tags
  const summaryNames = (['top', 'bottom', 'hat', 'hand'] as const)
    .map((slot) => ITEM_BY_ID.get(safe[slot]))
    .filter((i): i is NonNullable<typeof i> => Boolean(i && !i.id.endsWith('_none')))
    .map((i) => i.name)
    .slice(0, 4)
    .join(' · ');

  ctx.fillStyle = '#0969da';
  ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
  ctx.fillText(summaryNames || '기본 코디 세트', 44, 744);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pyquests-avatar-${opts.petName || 'cardi'}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
