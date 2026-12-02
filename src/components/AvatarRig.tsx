import { ITEM_BY_ID } from '../utils/petWardrobe';
import type { EquippedWardrobe, HatFitMode, WardrobeItem } from '../utils/petWardrobe';

const AVATAR_BASE = `${import.meta.env.BASE_URL}avatar/v2`;

function assetUrl(relPath: string): string {
  return `${AVATAR_BASE}/${relPath}`;
}

const LAYER_STYLE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  pointerEvents: 'none',
  userSelect: 'none',
};

/**
 * Painterly 2D Chibi Paper-Doll Renderer (380x440 locked coordinate rig).
 * Renders genuine pastel-illustrated WebP sprite layers matching the approved v2 design sheet:
 * - 3-state hair fitting (`hair_front`, `hair_hat` pressed crown, `hair_hood` tucked hood opening)
 * - Independent mix-and-match `top`, `bottom`, `shoes`, `hair`, `expr`, `hat`, `face`, `hand`
 * - Zero idle bounce and zero pose shift when previewing or equipping items
 */
export function ChibiPaperDoll({ equipped }: { equipped: EquippedWardrobe }) {
  const hatItem = ITEM_BY_ID.get(equipped.hat);
  const fitMode: HatFitMode = hatItem?.hatFitMode ?? 'none';

  const layers: string[] = [];

  // L1: Back hair (tucked inside closed hoods & space helmets)
  if (fitMode !== 'full_hood') {
    layers.push(`hair_back/${equipped.hair}.webp`);
  }

  // L2: Canonical Master Base Mannequin
  layers.push('base/mannequin.webp');

  // L3: Seamless Facial Expression Overlay
  if (equipped.expr !== 'expr_smile') {
    layers.push(`expr/${equipped.expr}.webp`);
  }

  // L4: Aligned Face Accessories (Glasses, Blush, Band-aid, Cyber Visor)
  if (equipped.face !== 'face_none') {
    layers.push(`face/${equipped.face}.webp`);
  }

  // L5: Footwear, Bottoms & Tops with natural cuff/bib layering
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

  // L6: Front Bangs & Side Locks (automatically masked for caps/hats & full hoods)
  if (fitMode === 'full_hood') {
    layers.push(`hair_hood/${equipped.hair}.webp`);
  } else if (fitMode === 'cap_brim') {
    layers.push(`hair_hat/${equipped.hair}.webp`);
  } else {
    layers.push(`hair_front/${equipped.hair}.webp`);
  }

  // L7: Contour-Fitted Headwear
  if (equipped.hat !== 'hat_none') {
    layers.push(`hats/${equipped.hat}.webp`);
  }

  // L8: Hand-Gripped Props with curled chibi rim fingers
  if (equipped.hand !== 'hand_none') {
    layers.push(`hands/${equipped.hand}.webp`);
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        userSelect: 'none',
      }}
      aria-hidden="true"
    >
      {/* Soft studio ground contact shadow */}
      <div
        style={{
          position: 'absolute',
          left: '26%',
          right: '26%',
          bottom: '5.5%',
          height: '5.5%',
          borderRadius: '50%',
          background: 'rgba(70, 44, 34, 0.11)',
          pointerEvents: 'none',
        }}
      />

      {layers.map((rel) => (
        <img
          key={rel}
          src={assetUrl(rel)}
          alt=""
          draggable={false}
          decoding="async"
          style={LAYER_STYLE}
        />
      ))}
    </div>
  );
}

/**
 * Painterly 160x160 shop card thumbnail for each of the 68 wardrobe items.
 */
export function AvatarItemThumb({ item }: { item: WardrobeItem }) {
  if (item.slot === 'bg') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: item.bgStyle ?? item.accent,
        }}
      />
    );
  }

  if (item.id.endsWith('_none')) {
    return (
      <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r="20"
          fill="none"
          stroke="#adb5bd"
          strokeWidth="3.2"
          strokeDasharray="5 4"
        />
        <path
          d="M 32,32 L 48,48 M 48,32 L 32,48"
          stroke="#868e96"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <img
      src={assetUrl(`thumbs/${item.id}.webp`)}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      style={{
        width: '88%',
        height: '88%',
        objectFit: 'contain',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    />
  );
}
