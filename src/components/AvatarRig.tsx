import type { EquippedWardrobe, WardrobeItem } from '../utils/petWardrobe';
import { avatarLayerPaths } from '../utils/avatarLayers';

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
 * Painterly 2D Chibi Paper-Doll Renderer (380x440 locked coordinate rig, Male & Female).
 */
export function ChibiPaperDoll({ equipped }: { equipped: EquippedWardrobe }) {
  const layers = avatarLayerPaths(equipped);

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
 * Painterly 160x160 shop card thumbnail for each wardrobe item.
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

  if (item.slot === 'base') {
    const baseSrc = item.id === 'base_male' ? 'base/mannequin_male.webp' : 'base/mannequin_female.webp';
    return (
      <img
        src={assetUrl(baseSrc)}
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
