import { DEFAULT_EQUIPPED, ITEM_BY_ID } from '../utils/petWardrobe';
import type { EquippedWardrobe, HatFitMode, WardrobeItem } from '../utils/petWardrobe';

const INK = '#432c24';
const SKIN = '#ffe6d3';
const SKIN_SHADE = '#f3cab0';

interface HairPalette {
  main: string;
  shade: string;
  hi: string;
  style: 'bob' | 'short' | 'comma' | 'wave' | 'wolf' | 'long';
}

const HAIR_MAP: Record<string, HairPalette> = {
  hair_brown_bob: { main: '#8c583a', shade: '#6e4229', hi: '#b57b58', style: 'bob' },
  hair_black_short: { main: '#343642', shade: '#22242e', hi: '#585c70', style: 'short' },
  hair_choco_comma: { main: '#6b4433', shade: '#4f3022', hi: '#94634d', style: 'comma' },
  hair_pink_wave: { main: '#ff9ebb', shade: '#e37899', hi: '#ffc7d9', style: 'wave' },
  hair_blonde_bob: { main: '#f5cb6c', shade: '#d9a843', hi: '#ffe5a3', style: 'bob' },
  hair_mint_wolf: { main: '#72d6c4', shade: '#4eb3a1', hi: '#a8ede0', style: 'wolf' },
  hair_lavender_long: { main: '#b197fc', shade: '#8b6de0', hi: '#d8cbff', style: 'long' },
};

interface SleeveSpec {
  fill: string;
  cuff: string;
  short?: boolean;
  stripe?: string;
}

function getSleeveSpec(topId: string): SleeveSpec {
  switch (topId) {
    case 'top_white_tee':
      return { fill: '#ffffff', cuff: '#e9ecef', short: true };
    case 'top_striped':
      return { fill: '#ffffff', cuff: '#339af0', stripe: '#4dabf7' };
    case 'top_hoodie_gray':
      return { fill: '#c8ccd4', cuff: '#aeb4be' };
    case 'top_hoodie_pink':
      return { fill: '#ffc2d4', cuff: '#ffa6c1' };
    case 'top_sweat_navy':
      return { fill: '#3b5bdb', cuff: '#2b44b0' };
    case 'top_cardigan':
      return { fill: '#fff3bf', cuff: '#ffe066' };
    case 'top_campus_vest':
      return { fill: '#ffffff', cuff: '#f1f3f5' };
    case 'top_check_shirt':
      return { fill: '#ff926b', cuff: '#e86f47' };
    case 'top_varsity':
      return { fill: '#ffffff', cuff: '#22b8cf' };
    case 'top_frog_coat':
      return { fill: '#96f2b5', cuff: '#69db90' };
    case 'top_wizard_robe':
      return { fill: '#b197fc', cuff: '#ffd43b' };
    case 'top_space_suit':
      return { fill: '#f1f7ff', cuff: '#74c0fc' };
    case 'top_cyber_jacket':
      return { fill: '#2b3044', cuff: '#38d9a9' };
    default:
      return { fill: '#ffffff', cuff: '#e9ecef', short: true };
  }
}

/**
 * Full 400x440 Chibi Paper-Doll Rig with:
 * - Single shared anatomical coordinate space (0.0px drift)
 * - 3-part hair with automatic hat-fit crown/back masking
 * - Separate Top + Bottom + Shoes slots
 * - Automatic right-arm pose switch (idle vs bent-elbow finger-grip sandwich)
 */
export function ChibiPaperDoll({ equipped }: { equipped: EquippedWardrobe }) {
  const hatItem = ITEM_BY_ID.get(equipped.hat);
  const fitMode: HatFitMode = hatItem?.hatFitMode ?? 'none';
  const holdingProp = equipped.hand !== 'hand_none';
  const sleeve = getSleeveSpec(equipped.top);
  const hair = HAIR_MAP[equipped.hair] ?? HAIR_MAP.hair_brown_bob;

  return (
    <svg
      viewBox="0 0 400 440"
      width="100%"
      height="100%"
      aria-hidden="true"
      style={{ display: 'block', userSelect: 'none' }}
    >
      <defs>
        {/* Clips hair bangs neatly inside hatband when wearing a snug cap/beret/beanie/wizard hat */}
        <clipPath id="avatar-bangs-under-hat">
          <path d="M 96,134 Q 200,122 304,134 L 310,260 L 90,260 Z" />
        </clipPath>
        {/* Clips hair bangs neatly inside full hood/helmet opening */}
        <clipPath id="avatar-hood-opening">
          <ellipse cx="200" cy="182" rx="76" ry="60" />
        </clipPath>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="200" cy="414" rx="64" ry="9" fill="rgba(67, 44, 36, 0.12)" />

      {/* L0.5: Back cape for wizard robe */}
      {equipped.top === 'top_wizard_robe' && (
        <path
          d="M 142,254 C 122,292 114,338 122,366 C 164,376 236,376 278,366 C 286,338 278,292 258,254 Z"
          fill="#845ef7"
          stroke={INK}
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
      )}

      {/* L1: Back Hair (automatically hidden inside full_hood / helmet!) */}
      {fitMode !== 'full_hood' && <HairBack hair={hair} />}

      {/* L2: Base Legs + Left Idle Arm + (if not holding prop) Right Idle Arm */}
      <LegsBase />
      <LeftArm sleeve={sleeve} />
      {!holdingProp && <RightArmIdle sleeve={sleeve} />}

      {/* L3: Shoes & Bottoms & Tops (with Overalls bib support) */}
      <ShoesLayer shoesId={equipped.shoes} />
      <BottomLayer bottomId={equipped.bottom} />
      <TopLayer topId={equipped.top} />
      {equipped.bottom === 'bot_overalls' && <OverallsBib />}

      {/* L4: Base Neck & Chubby Chibi Head */}
      <HeadBase />

      {/* L5: Facial Expression + Face Accessories (blush, bandaid, glasses, visor) */}
      <ExpressionLayer exprId={equipped.expr} />
      <FaceAccLayer faceId={equipped.face} />

      {/* L6: Front Bangs + Side Locks (masked cleanly according to hatFitMode!) */}
      <g
        clipPath={
          fitMode === 'full_hood'
            ? 'url(#avatar-hood-opening)'
            : fitMode === 'cap_brim'
              ? 'url(#avatar-bangs-under-hat)'
              : undefined
        }
      >
        <HairBangs
          hair={hair}
          hideSides={fitMode === 'full_hood'}
          showFringe={fitMode === 'cap_brim' || fitMode === 'full_hood'}
        />
      </g>

      {/* L7: Top Hair Crown Dome (automatically pressed/hidden under cap_brim & full_hood!) */}
      {fitMode !== 'cap_brim' && fitMode !== 'full_hood' && <HairCrown hair={hair} />}

      {/* L8: Contour-Fitted Headwear (hats, hoods, ear-hugging headset, space helmet, pins) */}
      <HatLayer hatId={equipped.hat} />

      {/* L9: Hand-Grip Sandwich (Bent Right Arm -> Held Prop -> Overlapping Front Fingers!) */}
      {holdingProp && <HandGripSandwich handId={equipped.hand} sleeve={sleeve} />}
    </svg>
  );
}

/**
 * Renders an isolated close-up SVG thumbnail for any of the 68 shop items!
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

  // Empty/reset options ("모자 벗기", "장식 없음", "빈손")
  if (item.id.endsWith('_none')) {
    return (
      <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
        <circle cx="40" cy="40" r="20" fill="none" stroke="#adb5bd" strokeWidth="3.5" strokeDasharray="5 4" />
        <path d="M 32,32 L 48,48 M 48,32 L 32,48" stroke="#868e96" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Zoomed viewport tailored to each slot so every item fills its thumbnail card crisply!
  const viewBoxBySlot: Record<string, string> = {
    top: '115 236 170 125',
    bottom: '130 300 140 105',
    shoes: '132 356 136 72',
    hair: '92 66 216 196',
    expr: '118 128 164 114',
    hat: '88 42 224 210',
    face: '112 136 176 96',
    hand: '192 214 148 148',
  };

  const sampleEquipped: EquippedWardrobe = {
    ...DEFAULT_EQUIPPED,
    [item.slot]: item.id,
  };

  if (item.slot === 'top') {
    const sl = getSleeveSpec(item.id);
    return (
      <svg viewBox={viewBoxBySlot.top} width="100%" height="100%" aria-hidden="true">
        <LeftArm sleeve={sl} />
        <RightArmIdle sleeve={sl} />
        <TopLayer topId={item.id} />
      </svg>
    );
  }
  if (item.slot === 'bottom') {
    return (
      <svg viewBox={viewBoxBySlot.bottom} width="100%" height="100%" aria-hidden="true">
        <LegsBase />
        <BottomLayer bottomId={item.id} />
        {item.id === 'bot_overalls' && <OverallsBib />}
      </svg>
    );
  }
  if (item.slot === 'shoes') {
    return (
      <svg viewBox={viewBoxBySlot.shoes} width="100%" height="100%" aria-hidden="true">
        <LegsBase />
        <ShoesLayer shoesId={item.id} />
      </svg>
    );
  }
  if (item.slot === 'expr') {
    return (
      <svg viewBox={viewBoxBySlot.expr} width="100%" height="100%" aria-hidden="true">
        <HeadBase />
        <ExpressionLayer exprId={item.id} />
      </svg>
    );
  }
  if (item.slot === 'face') {
    return (
      <svg viewBox={viewBoxBySlot.face} width="100%" height="100%" aria-hidden="true">
        <HeadBase />
        <ExpressionLayer exprId="expr_smile" />
        <FaceAccLayer faceId={item.id} />
      </svg>
    );
  }
  if (item.slot === 'hair') {
    const h = HAIR_MAP[item.id] ?? HAIR_MAP.hair_brown_bob;
    return (
      <svg viewBox={viewBoxBySlot.hair} width="100%" height="100%" aria-hidden="true">
        <HairBack hair={h} />
        <HeadBase />
        <HairBangs hair={h} hideSides={false} showFringe={false} />
        <HairCrown hair={h} />
      </svg>
    );
  }
  if (item.slot === 'hat') {
    return (
      <svg viewBox={viewBoxBySlot.hat} width="100%" height="100%" aria-hidden="true">
        <HeadBase opacity={0.35} />
        <HatLayer hatId={item.id} />
      </svg>
    );
  }
  if (item.slot === 'hand') {
    return (
      <svg viewBox={viewBoxBySlot.hand} width="100%" height="100%" aria-hidden="true">
        <HandGripSandwich handId={sampleEquipped.hand} sleeve={getSleeveSpec('top_hoodie_gray')} />
      </svg>
    );
  }

  return null;
}

/* ==================== ANATOMICAL BASE LAYERS ==================== */

function HeadBase({ opacity = 1 }: { opacity?: number }) {
  return (
    <g opacity={opacity}>
      {/* Neck */}
      <path
        d="M 185,234 L 185,258 Q 200,265 215,258 L 215,234 Z"
        fill={SKIN_SHADE}
        stroke={INK}
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      {/* Left & Right Ears */}
      <ellipse cx="115" cy="184" rx="15" ry="18" fill={SKIN} stroke={INK} strokeWidth="4.6" />
      <path d="M 111,180 Q 116,184 112,191" fill="none" stroke="#e3b196" strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="285" cy="184" rx="15" ry="18" fill={SKIN} stroke={INK} strokeWidth="4.6" />
      <path d="M 289,180 Q 284,184 288,191" fill="none" stroke="#e3b196" strokeWidth="3.2" strokeLinecap="round" />

      {/* Plump Chibi Head Contour */}
      <path
        d="M 200,90 C 258,90 284,126 284,175 C 284,217 256,242 200,242 C 144,242 116,217 116,175 C 116,126 142,90 200,90 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {/* Soft natural cheek glow */}
      <ellipse cx="144" cy="198" rx="16" ry="10" fill="#ff9eb5" opacity="0.38" />
      <ellipse cx="256" cy="198" rx="16" ry="10" fill="#ff9eb5" opacity="0.38" />
      {/* Tiny cute nose */}
      <ellipse cx="200" cy="193" rx="2.4" ry="1.8" fill="#d9a184" />
    </g>
  );
}

function LegsBase() {
  return (
    <g>
      <rect x="160" y="328" width="28" height="66" rx="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />
      <rect x="212" y="328" width="28" height="66" rx="12" fill={SKIN} stroke={INK} strokeWidth="4.6" />
      {/* Subtle knee blush */}
      <ellipse cx="174" cy="364" rx="6" ry="3.5" fill="#f3bfa4" opacity="0.6" />
      <ellipse cx="226" cy="364" rx="6" ry="3.5" fill="#f3bfa4" opacity="0.6" />
    </g>
  );
}

function LeftArm({ sleeve }: { sleeve: SleeveSpec }) {
  return (
    <g>
      {/* Bare lower arm & cute mitten hand */}
      <path
        d="M 152,258 C 138,274 128,298 124,318 C 122,327 130,333 137,329 C 143,326 146,318 149,308 L 158,280 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {/* Sleeve */}
      {sleeve.short ? (
        <path
          d="M 154,255 C 142,265 134,279 131,291 L 151,298 L 160,274 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
      ) : (
        <g>
          <path
            d="M 154,255 C 139,270 129,292 125,311 L 146,317 L 160,276 Z"
            fill={sleeve.fill}
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {sleeve.stripe && (
            <path d="M 134,286 L 153,293 M 130,298 L 149,305" stroke={sleeve.stripe} strokeWidth="4" />
          )}
          <path d="M 125,308 L 147,314" stroke={sleeve.cuff} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function RightArmIdle({ sleeve }: { sleeve: SleeveSpec }) {
  return (
    <g>
      <path
        d="M 248,258 C 262,274 272,298 276,318 C 278,327 270,333 263,329 C 257,326 254,318 251,308 L 242,280 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {sleeve.short ? (
        <path
          d="M 246,255 C 258,265 266,279 269,291 L 249,298 L 240,274 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
      ) : (
        <g>
          <path
            d="M 246,255 C 261,270 271,292 275,311 L 254,317 L 240,276 Z"
            fill={sleeve.fill}
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {sleeve.stripe && (
            <path d="M 266,286 L 247,293 M 270,298 L 251,305" stroke={sleeve.stripe} strokeWidth="4" />
          )}
          <path d="M 275,308 L 253,314" stroke={sleeve.cuff} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/* ==================== 3-PART HAIR SYSTEM ==================== */

function HairBack({ hair }: { hair: HairPalette }) {
  if (hair.style === 'short' || hair.style === 'comma') {
    return (
      <path
        d="M 116,168 C 110,196 116,222 128,236 L 272,236 C 284,222 290,196 284,168 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
    );
  }
  if (hair.style === 'long') {
    return (
      <path
        d="M 110,156 C 94,205 94,274 108,322 C 120,330 136,326 144,314 L 256,314 C 264,326 280,330 292,322 C 306,274 306,205 290,156 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
    );
  }
  if (hair.style === 'wave' || hair.style === 'wolf') {
    return (
      <path
        d="M 108,158 C 94,194 96,232 112,256 C 102,262 108,274 124,272 L 276,272 C 292,274 298,262 288,256 C 304,232 306,194 292,158 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
    );
  }
  // Classic rounded bob
  return (
    <path
      d="M 108,156 C 96,196 100,238 122,254 C 134,260 148,256 156,248 L 244,248 C 252,256 266,260 278,254 C 300,238 304,196 292,156 Z"
      fill={hair.shade}
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
  );
}

function HairBangs({
  hair,
  hideSides,
  showFringe,
}: {
  hair: HairPalette;
  hideSides: boolean;
  showFringe: boolean;
}) {
  return (
    <g>
      {/* Side temple locks framing cheeks smoothly (hidden inside closed hoods) */}
      {!hideSides && hair.style !== 'short' && (
        <g>
          <path
            d="M 116,136 C 105,166 106,208 122,238 C 133,234 136,212 133,176 Z"
            fill={hair.main}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path
            d="M 284,136 C 295,166 294,208 278,238 C 267,234 264,212 267,176 Z"
            fill={hair.main}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
        </g>
      )}
      {/* Forehead fringe bangs shown when HairCrown is pressed/hidden under a hat or hood */}
      {showFringe &&
        (hair.style === 'comma' ? (
          <path
            d="M 114,114 L 286,114 L 286,148 C 268,162 252,166 238,150 C 228,168 206,176 196,152 C 184,172 158,170 148,150 C 136,160 124,158 114,148 Z"
            fill={hair.main}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 114,114 L 286,114 L 286,148 C 274,158 262,162 252,146 L 244,164 C 230,162 220,152 214,140 L 204,166 C 190,166 180,154 174,140 L 164,164 C 150,162 140,154 134,144 C 126,156 120,156 114,148 Z"
            fill={hair.main}
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
        ))}
    </g>
  );
}

function HairCrown({ hair }: { hair: HairPalette }) {
  return (
    <g>
      {/* Seamless top hair dome with natural chibi strand splits */}
      <path
        d={
          hair.style === 'comma'
            ? 'M 113,148 C 106,102 142,74 200,74 C 258,74 294,102 287,148 C 269,162 252,166 238,150 C 228,168 206,176 196,152 C 184,172 158,170 148,150 C 136,160 124,158 113,148 Z'
            : 'M 113,150 C 106,102 142,74 200,74 C 258,74 294,102 287,150 C 275,158 263,160 252,146 L 244,164 C 230,162 220,152 214,140 L 204,166 C 190,166 180,154 174,140 L 164,164 C 150,162 140,154 134,144 C 125,156 119,156 113,150 Z'
        }
        fill={hair.main}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {/* Part-line detail & glossy angel-ring hair highlights */}
      <path d="M 198,76 Q 194,96 198,114" fill="none" stroke={hair.shade} strokeWidth="3.2" strokeLinecap="round" opacity="0.55" />
      <ellipse cx="156" cy="108" rx="17" ry="7" transform="rotate(-20 156 108)" fill={hair.hi} opacity="0.88" />
      <circle cx="181" cy="100" r="5" fill={hair.hi} opacity="0.88" />
      <ellipse cx="242" cy="108" rx="14" ry="6" transform="rotate(20 242 108)" fill={hair.hi} opacity="0.78" />
    </g>
  );
}

/* ==================== EXPRESSIONS (8종) ==================== */

function ExpressionLayer({ exprId }: { exprId: string }) {
  const brow = (
    <g fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round">
      <path d="M 150,158 Q 162,153 174,157" />
      <path d="M 226,157 Q 238,153 250,158" />
    </g>
  );

  switch (exprId) {
    case 'expr_happy':
      return (
        <g>
          {brow}
          <ChibiEye cx={162} cy={180} />
          <ChibiEye cx={238} cy={180} />
          <path
            d="M 188,205 Q 200,203 212,205 C 212,218 188,218 188,205 Z"
            fill="#ff7b8b"
            stroke={INK}
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path d="M 193,212 Q 200,216 207,212" fill="none" stroke="#ffc9d2" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'expr_star':
      return (
        <g>
          <g fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round">
            <path d="M 149,156 L 175,161" />
            <path d="M 251,156 L 225,161" />
          </g>
          <ChibiEye cx={162} cy={180} star />
          <ChibiEye cx={238} cy={180} star />
          <path d="M 191,205 Q 200,214 209,205" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        </g>
      );
    case 'expr_wink':
      return (
        <g>
          {brow}
          <ChibiEye cx={162} cy={180} />
          <path
            d="M 225,182 Q 238,170 251,182"
            fill="none"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path d="M 190,206 Q 200,215 210,206" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        </g>
      );
    case 'expr_cat':
      return (
        <g>
          {brow}
          <ChibiEye cx={162} cy={180} />
          <ChibiEye cx={238} cy={180} />
          <path
            d="M 188,207 Q 194,214 200,207 Q 206,214 212,207"
            fill="none"
            stroke={INK}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'expr_sleepy':
      return (
        <g>
          <path d="M 149,181 Q 162,189 175,181" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M 225,181 Q 238,189 251,181" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <ellipse cx="200" cy="209" rx="4.5" ry="3.8" fill="#ff9eb5" stroke={INK} strokeWidth="3.4" />
        </g>
      );
    case 'expr_cool':
      return (
        <g>
          <path d="M 148,162 L 176,160" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M 224,160 L 252,162" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <ChibiEye cx={162} cy={181} halfLid />
          <ChibiEye cx={238} cy={181} halfLid />
          <path d="M 192,209 Q 203,212 211,205" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        </g>
      );
    case 'expr_heart':
      return (
        <g>
          {brow}
          <ChibiEye cx={162} cy={180} heart />
          <ChibiEye cx={238} cy={180} heart />
          <path
            d="M 190,206 Q 200,216 210,206"
            fill="none"
            stroke={INK}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        </g>
      );
    default:
      return (
        <g>
          {brow}
          <ChibiEye cx={162} cy={180} />
          <ChibiEye cx={238} cy={180} />
          <path d="M 191,206 Q 200,214 209,206" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        </g>
      );
  }
}

function ChibiEye({
  cx,
  cy,
  star,
  heart,
  halfLid,
}: {
  cx: number;
  cy: number;
  star?: boolean;
  heart?: boolean;
  halfLid?: boolean;
}) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx="13.5" ry="15" fill={INK} />
      <ellipse cx={cx} cy={cy + 4} rx="9.5" ry="8" fill="#7c4d3a" />
      {star ? (
        <path
          d={`M ${cx},${cy - 8} L ${cx + 2.6},${cy - 2.6} L ${cx + 8},${cy} L ${cx + 2.6},${cy + 2.6} L ${cx},${cy + 8} L ${cx - 2.6},${cy + 2.6} L ${cx - 8},${cy} L ${cx - 2.6},${cy - 2.6} Z`}
          fill="#ffe066"
        />
      ) : heart ? (
        <path
          d={`M ${cx},${cy + 6} C ${cx - 9},${cy} ${cx - 9},${cy - 7} ${cx - 4},${cy - 7} C ${cx - 1},${cy - 7} ${cx},${cy - 4} ${cx},${cy - 4} C ${cx},${cy - 4} ${cx + 1},${cy - 7} ${cx + 4},${cy - 7} C ${cx + 9},${cy - 7} ${cx + 9},${cy} ${cx},${cy + 6} Z`}
          fill="#ff8fab"
        />
      ) : (
        <>
          <circle cx={cx - 4.2} cy={cy - 5.2} r="4.6" fill="#ffffff" />
          <circle cx={cx + 4.5} cy={cy + 4.8} r="2.2" fill="#ffffff" opacity="0.9" />
        </>
      )}
      {halfLid && (
        <path
          d={`M ${cx - 15},${cy - 6} L ${cx + 15},${cy - 6} A 14,12 0 0 0 ${cx - 15},${cy - 6} Z`}
          fill={SKIN}
          stroke={INK}
          strokeWidth="3.6"
        />
      )}
    </g>
  );
}

/* ==================== FACE ACCESSORIES (7종) ==================== */

function FaceAccLayer({ faceId }: { faceId: string }) {
  switch (faceId) {
    case 'face_blush':
      return (
        <g>
          <ellipse cx="141" cy="200" rx="19" ry="11" fill="#ff8fab" opacity="0.55" />
          <ellipse cx="259" cy="200" rx="19" ry="11" fill="#ff8fab" opacity="0.55" />
          <path d="M 136,198 L 140,203 M 143,198 L 147,203" stroke="#e64980" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M 253,198 L 257,203 M 260,198 L 264,203" stroke="#e64980" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <circle cx="126" cy="192" r="3.5" fill="#ffd43b" />
          <circle cx="274" cy="192" r="3.5" fill="#ffd43b" />
        </g>
      );
    case 'face_bandaid':
      return (
        <g transform="rotate(-8 200 192)">
          <rect x="186" y="185" width="28" height="12" rx="5" fill="#fff4e6" stroke={INK} strokeWidth="2.8" />
          <rect x="195" y="187" width="10" height="8" rx="2" fill="#ffd8a8" />
        </g>
      );
    case 'face_round_glasses':
      return (
        <g>
          <line x1="118" y1="178" x2="138" y2="180" stroke="#8c583a" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="262" y1="180" x2="282" y2="178" stroke="#8c583a" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="162" cy="181" r="23" fill="rgba(165, 243, 252, 0.22)" stroke="#7f4f24" strokeWidth="4" />
          <circle cx="238" cy="181" r="23" fill="rgba(165, 243, 252, 0.22)" stroke="#7f4f24" strokeWidth="4" />
          <path d="M 185,181 Q 200,175 215,181" fill="none" stroke="#7f4f24" strokeWidth="4" strokeLinecap="round" />
          <path d="M 149,169 L 158,164 M 225,169 L 234,164" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case 'face_horn_glasses':
      return (
        <g>
          <line x1="118" y1="176" x2="136" y2="177" stroke="#2b211e" strokeWidth="4.4" strokeLinecap="round" />
          <line x1="264" y1="177" x2="282" y2="176" stroke="#2b211e" strokeWidth="4.4" strokeLinecap="round" />
          <rect x="137" y="162" width="49" height="36" rx="11" fill="rgba(255,255,255,0.18)" stroke="#2b211e" strokeWidth="5.2" />
          <rect x="214" y="162" width="49" height="36" rx="11" fill="rgba(255,255,255,0.18)" stroke="#2b211e" strokeWidth="5.2" />
          <path d="M 186,175 L 214,175" stroke="#2b211e" strokeWidth="5.2" />
        </g>
      );
    case 'face_sunglasses':
      return (
        <g>
          <line x1="117" y1="176" x2="134" y2="177" stroke={INK} strokeWidth="4.4" />
          <line x1="266" y1="177" x2="283" y2="176" stroke={INK} strokeWidth="4.4" />
          <rect x="134" y="163" width="52" height="34" rx="10" fill="#2b2638" stroke={INK} strokeWidth="4.4" />
          <rect x="214" y="163" width="52" height="34" rx="10" fill="#2b2638" stroke={INK} strokeWidth="4.4" />
          <path d="M 186,174 Q 200,170 214,174" fill="none" stroke={INK} strokeWidth="4.4" />
          <path d="M 144,170 L 156,188 M 224,170 L 236,188" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'face_cyber_visor':
      return (
        <g>
          <defs>
            <linearGradient id="cyber-visor-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#63e6be" stopOpacity="0.78" />
              <stop offset="55%" stopColor="#74c0fc" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ff8fab" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <path
            d="M 126,164 Q 200,154 274,164 L 270,194 Q 236,198 200,188 Q 164,198 130,194 Z"
            fill="url(#cyber-visor-grad)"
            stroke={INK}
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path d="M 140,171 L 172,168" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    default:
      return null;
  }
}

/* ==================== CONTOUR-FITTED HEADWEAR (11종) ==================== */

function HatLayer({ hatId }: { hatId: string }) {
  switch (hatId) {
    case 'hat_sprout':
      return (
        <g>
          <path d="M 200,82 Q 202,62 196,52" fill="none" stroke="#37b24d" strokeWidth="5.2" strokeLinecap="round" />
          <path
            d="M 197,56 C 176,42 162,56 178,70 C 186,76 196,68 197,56 Z"
            fill="#8ce99a"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 197,56 C 216,38 234,50 220,66 C 212,74 200,68 197,56 Z"
            fill="#69db7c"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'hat_ribbon':
      return (
        <g>
          <path
            d="M 200,82 C 172,56 150,70 162,92 C 172,106 190,94 200,86 Z"
            fill="#ff6b6b"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M 200,82 C 228,56 250,70 238,92 C 228,106 210,94 200,86 Z"
            fill="#ff6b6b"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <circle cx="200" cy="84" r="9.5" fill="#fa5252" stroke={INK} strokeWidth="4.2" />
        </g>
      );
    case 'hat_beanie':
      return (
        <g>
          {/* Snug dome wrapping exact skull */}
          <path
            d="M 114,142 C 114,88 150,66 200,66 C 250,66 286,88 286,142 Z"
            fill="#ffe8a3"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <circle cx="200" cy="60" r="13" fill="#fff4cc" stroke={INK} strokeWidth="4.2" />
          {/* Folded ribbed cuff */}
          <path
            d="M 110,126 Q 200,114 290,126 L 288,148 Q 200,136 112,148 Z"
            fill="#ffd46b"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path d="M 145,124 L 145,144 M 180,121 L 180,141 M 220,121 L 220,141 M 255,124 L 255,144" stroke={INK} strokeWidth="3" opacity="0.55" />
        </g>
      );
    case 'hat_cap_navy':
      return (
        <g>
          {/* Snug fitted baseball cap dome */}
          <path
            d="M 114,140 C 114,84 150,68 200,68 C 250,68 286,84 286,140 Q 200,124 114,140 Z"
            fill="#3b5bdb"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <ellipse cx="200" cy="66" rx="8" ry="4" fill="#2b44b0" stroke={INK} strokeWidth="3.8" />
          {/* Cute pixel-heart emblem */}
          <path
            d="M 200,111 C 190,104 189,95 195,95 C 198,95 200,98 200,98 C 200,98 202,95 205,95 C 211,95 210,104 200,111 Z"
            fill="#ff8fab"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Curved front visor hugging forehead */}
          <path
            d="M 112,138 Q 200,116 296,144 C 288,156 264,154 238,144 Q 180,130 112,144 Z"
            fill="#2b44b0"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'hat_beret':
      return (
        <g>
          <path
            d="M 106,136 C 98,96 146,66 212,72 C 268,76 298,104 286,138 Q 200,124 106,136 Z"
            fill="#ff8787"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path d="M 204,71 L 210,59" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 114,136 Q 200,124 284,138" fill="none" stroke="#e05656" strokeWidth="5" />
        </g>
      );
    case 'hat_frog_hood':
      return (
        <g>
          {/* Full frog hood wrapping head and snapping under chin, leaving face cutout open! */}
          <path
            d="M 200,68 C 268,68 304,114 302,178 C 300,226 262,252 200,252 C 138,252 100,226 98,178 C 96,114 132,68 200,68 Z
               M 200,118 C 154,118 126,144 126,182 C 126,218 156,238 200,238 C 244,238 274,218 274,182 C 274,144 246,118 200,118 Z"
            fill="#96f2b5"
            fillRule="evenodd"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {/* Cute protruding frog eyes on top */}
          <circle cx="152" cy="76" r="22" fill="#96f2b5" stroke={INK} strokeWidth="4.6" />
          <circle cx="152" cy="76" r="12" fill={INK} />
          <circle cx="148" cy="72" r="4" fill="#ffffff" />

          <circle cx="248" cy="76" r="22" fill="#96f2b5" stroke={INK} strokeWidth="4.6" />
          <circle cx="248" cy="76" r="12" fill={INK} />
          <circle cx="244" cy="72" r="4" fill="#ffffff" />

          {/* Chin snap button */}
          <circle cx="200" cy="245" r="4.5" fill="#69db90" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'hat_cat_headset':
      return (
        <g>
          {/* Headband arch following exact crown curvature */}
          <path
            d="M 106,168 C 104,96 144,68 200,68 C 256,68 296,96 294,168"
            fill="none"
            stroke={INK}
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 106,168 C 104,96 144,68 200,68 C 256,68 296,96 294,168"
            fill="none"
            stroke="#fff4dc"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          {/* Cute cat ears integrated onto the arch */}
          <path d="M 126,98 L 132,58 L 168,76 Z" fill="#fff4dc" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <path d="M 135,92 L 139,68 L 160,79 Z" fill="#ff9ebb" />
          <path d="M 274,98 L 268,58 L 232,76 Z" fill="#fff4dc" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <path d="M 265,92 L 261,68 L 240,79 Z" fill="#ff9ebb" />
          {/* Side earcups hugging outer ears (completely outside cheeks & eyes!) */}
          <rect x="92" y="156" width="24" height="54" rx="12" fill="#ffa8c2" stroke={INK} strokeWidth="4.4" />
          <rect x="97" y="164" width="8" height="38" rx="4" fill="#fff4dc" />
          <rect x="284" y="156" width="24" height="54" rx="12" fill="#ffa8c2" stroke={INK} strokeWidth="4.4" />
          <rect x="295" y="164" width="8" height="38" rx="4" fill="#fff4dc" />
        </g>
      );
    case 'hat_wizard':
      return (
        <g>
          {/* Pointy starry cone */}
          <path
            d="M 120,132 C 142,80 176,44 208,36 C 228,32 242,48 232,58 C 220,62 218,54 212,58 C 234,82 256,106 280,132 Z"
            fill="#b197fc"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {/* Gold hatband */}
          <path d="M 122,128 Q 200,112 278,128" fill="none" stroke="#ffd43b" strokeWidth="7.5" strokeLinecap="round" />
          {/* Curved front brim hugging forehead cleanly with zero side gap */}
          <path
            d="M 84,148 Q 200,104 316,148 Q 200,128 84,148 Z"
            fill="#9775fa"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          {/* Little stars on cone */}
          <circle cx="182" cy="88" r="5" fill="#ffe066" />
          <circle cx="216" cy="98" r="4" fill="#ffe066" />
          <circle cx="198" cy="64" r="3.5" fill="#fff3bf" />
        </g>
      );
    case 'hat_space_helmet':
      return (
        <g>
          {/* Outer astronaut helmet shell with face window cutout */}
          <path
            d="M 200,64 C 272,64 308,110 308,174 C 308,226 268,252 200,252 C 132,252 92,226 92,174 C 92,110 128,64 200,64 Z
               M 200,108 C 148,108 122,138 122,178 C 122,216 152,234 200,234 C 248,234 278,216 278,178 C 278,138 252,108 200,108 Z"
            fill="#eef6ff"
            fillRule="evenodd"
            stroke={INK}
            strokeWidth="4.6"
          />
          {/* Ear pods */}
          <rect x="82" y="154" width="14" height="44" rx="7" fill="#74c0fc" stroke={INK} strokeWidth="4.2" />
          <rect x="304" y="154" width="14" height="44" rx="7" fill="#74c0fc" stroke={INK} strokeWidth="4.2" />
          {/* Subtle glass reflection arc */}
          <path d="M 138,128 Q 160,114 188,116" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    case 'hat_crown':
      return (
        <g transform="rotate(10 226 74)">
          <path
            d="M 196,86 L 192,52 L 212,68 L 226,46 L 240,68 L 260,52 L 256,86 Q 226,92 196,86 Z"
            fill="#ffd43b"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <circle cx="226" cy="72" r="5" fill="#ff6b8b" stroke={INK} strokeWidth="2.4" />
          <circle cx="208" cy="75" r="3.5" fill="#38d9a9" />
          <circle cx="244" cy="75" r="3.5" fill="#4dabf7" />
        </g>
      );
    default:
      return null;
  }
}

/* ==================== TOPS (13종 · HEADLESS TORSO) ==================== */

function TopLayer({ topId }: { topId: string }) {
  const baseTorso = 'M 152,253 Q 200,264 248,253 C 254,278 258,308 256,331 Q 200,339 144,331 C 142,308 146,278 152,253 Z';

  switch (topId) {
    case 'top_striped':
      return (
        <g>
          <path d={baseTorso} fill="#ffffff" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 150,274 L 250,274 M 148,292 L 252,292 M 146,310 L 254,310 M 145,326 L 255,326" stroke="#4dabf7" strokeWidth="5.5" />
          <path d={baseTorso} fill="none" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 178,255 Q 200,268 222,255" fill="none" stroke="#339af0" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'top_hoodie_gray':
    case 'top_hoodie_pink': {
      const main = topId === 'top_hoodie_pink' ? '#ffc2d4' : '#c8ccd4';
      const pocket = topId === 'top_hoodie_pink' ? '#ffa6c1' : '#b2b8c2';
      return (
        <g>
          <path d={baseTorso} fill={main} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          {/* Cozy hood collar */}
          <path
            d="M 160,252 Q 200,274 240,252 Q 232,268 200,270 Q 168,268 160,252 Z"
            fill={pocket}
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Kangaroo pocket & drawstrings */}
          <path d="M 168,302 L 232,302 L 238,328 L 162,328 Z" fill={pocket} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M 188,266 L 188,294 M 212,266 L 212,294" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    }
    case 'top_sweat_navy':
      return (
        <g>
          <path d={baseTorso} fill="#3b5bdb" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 186,258 L 200,272 L 214,258" fill="none" stroke="#748ffc" strokeWidth="3.6" strokeLinejoin="round" />
          {/* Cute code tag on chest */}
          <rect x="182" y="282" width="36" height="22" rx="6" fill="#edf2ff" stroke={INK} strokeWidth="3" />
          <path d="M 193,289 L 188,293 L 193,297 M 207,289 L 212,293 L 207,297" fill="none" stroke="#3b5bdb" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'top_cardigan':
      return (
        <g>
          <path d={baseTorso} fill="#fff3bf" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 180,255 L 200,288 L 220,255 Z" fill="#ffffff" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <line x1="200" y1="288" x2="200" y2="334" stroke={INK} strokeWidth="3.8" />
          <circle cx="200" cy="298" r="3.5" fill="#a66d3b" />
          <circle cx="200" cy="312" r="3.5" fill="#a66d3b" />
          <circle cx="200" cy="325" r="3.5" fill="#a66d3b" />
        </g>
      );
    case 'top_campus_vest':
      return (
        <g>
          <path d={baseTorso} fill="#f6e6c8" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          {/* White shirt collar & red ribbon */}
          <path d="M 178,254 L 200,282 L 222,254 Z" fill="#ffffff" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 200,268 L 188,262 L 190,276 Z M 200,268 L 212,262 L 210,276 Z" fill="#e03131" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 146,326 L 254,326" stroke="#d9bc8c" strokeWidth="4.5" />
        </g>
      );
    case 'top_check_shirt':
      return (
        <g>
          <path d={baseTorso} fill="#ff926b" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 164,256 L 164,332 M 236,256 L 236,332 M 148,284 L 252,284 M 146,310 L 254,310" stroke="#d95b38" strokeWidth="3.5" opacity="0.55" />
          {/* Inner white tee panel */}
          <path d="M 184,256 L 216,256 L 218,334 L 182,334 Z" fill="#ffffff" stroke={INK} strokeWidth="3.8" />
        </g>
      );
    case 'top_varsity':
      return (
        <g>
          <path d={baseTorso} fill="#1098ad" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <line x1="200" y1="260" x2="200" y2="334" stroke="#ffffff" strokeWidth="4" />
          <circle cx="193" cy="278" r="2.6" fill="#ffffff" />
          <circle cx="193" cy="296" r="2.6" fill="#ffffff" />
          <circle cx="193" cy="314" r="2.6" fill="#ffffff" />
          {/* Varsity 'P' letter patch */}
          <rect x="214" y="274" width="18" height="22" rx="4" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
          <text x="223" y="290" textAnchor="middle" fontSize="14" fontWeight="900" fill="#1098ad" fontFamily="sans-serif">P</text>
        </g>
      );
    case 'top_frog_coat':
      return (
        <g>
          <path
            d="M 152,253 Q 200,264 248,253 L 264,338 Q 200,346 136,338 Z"
            fill="#96f2b5"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <line x1="200" y1="260" x2="200" y2="342" stroke={INK} strokeWidth="3.6" />
          <circle cx="191" cy="282" r="3.5" fill="#40c057" stroke={INK} strokeWidth="2.4" />
          <circle cx="191" cy="306" r="3.5" fill="#40c057" stroke={INK} strokeWidth="2.4" />
          <path d="M 154,312 L 174,318 M 246,312 L 226,318" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
        </g>
      );
    case 'top_wizard_robe':
      return (
        <g>
          <path
            d="M 152,253 Q 200,264 248,253 L 266,346 Q 200,354 134,346 Z"
            fill="#b197fc"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path d="M 186,258 L 176,348 L 224,348 L 214,258 Z" fill="#9775fa" stroke={INK} strokeWidth="3.6" />
          {/* Golden star clasp */}
          <circle cx="200" cy="268" r="8.5" fill="#ffd43b" stroke={INK} strokeWidth="3.2" />
          <circle cx="160" cy="306" r="4" fill="#ffe066" />
          <circle cx="240" cy="316" r="4.5" fill="#ffe066" />
        </g>
      );
    case 'top_space_suit':
      return (
        <g>
          <path d={baseTorso} fill="#f1f7ff" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M 152,256 Q 200,270 248,256" fill="none" stroke="#74c0fc" strokeWidth="6" strokeLinecap="round" />
          <rect x="176" y="278" width="48" height="32" rx="8" fill="#d0ebff" stroke={INK} strokeWidth="3.6" />
          <circle cx="200" cy="294" r="8" fill="#ffd43b" stroke={INK} strokeWidth="2.8" />
          <path d="M 145,324 L 255,324" stroke="#74c0fc" strokeWidth="5.5" />
        </g>
      );
    case 'top_cyber_jacket':
      return (
        <g>
          <path d={baseTorso} fill="#2b3044" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          {/* Neon mint inner core + neon pink accents */}
          <rect x="191" y="258" width="18" height="75" fill="#63e6be" stroke={INK} strokeWidth="3.4" />
          <path d="M 158,274 L 184,284 M 242,274 L 216,284" stroke="#63e6be" strokeWidth="4" strokeLinecap="round" />
          <path d="M 156,312 L 182,304 M 244,312 L 218,304" stroke="#ff8fab" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    default:
      return <path d={baseTorso} fill="#ffffff" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />;
  }
}

/* ==================== BOTTOMS (9종) & SHOES (6종) ==================== */

function BottomLayer({ bottomId }: { bottomId: string }) {
  const fullPants = (fill: string, stripe?: string, cuff?: string) => (
    <g>
      <path
        d="M 148,328 L 252,328 L 246,386 L 210,386 L 204,352 L 196,352 L 190,386 L 154,386 Z"
        fill={fill}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      {stripe && <path d="M 155,332 L 158,384 M 245,332 L 242,384" stroke={stripe} strokeWidth="4" />}
      {cuff && <path d="M 154,382 L 190,382 M 210,382 L 246,382" stroke={cuff} strokeWidth="5.5" strokeLinecap="round" />}
    </g>
  );

  switch (bottomId) {
    case 'bot_denim_jeans':
      return fullPants('#5c85d6', '#91b4ff');
    case 'bot_jogger_black':
      return fullPants('#3b3e4a', undefined, '#252730');
    case 'bot_beige_chinos':
      return fullPants('#ebd3b0');
    case 'bot_cargo_khaki':
      return (
        <g>
          {fullPants('#8ca378')}
          <rect x="148" y="348" width="14" height="18" rx="3" fill="#768f63" stroke={INK} strokeWidth="3.2" />
          <rect x="238" y="348" width="14" height="18" rx="3" fill="#768f63" stroke={INK} strokeWidth="3.2" />
        </g>
      );
    case 'bot_space_pants':
      return fullPants('#eef6ff', undefined, '#74c0fc');
    case 'bot_cyber_pants':
      return fullPants('#25293a', '#ff8fab', '#63e6be');
    case 'bot_overalls':
      return fullPants('#6495ed');
    case 'bot_plaid_skirt':
      return (
        <g>
          <path
            d="M 148,326 L 252,326 L 264,362 Q 200,368 136,362 Z"
            fill="#9c7a63"
            stroke={INK}
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path d="M 168,328 L 162,363 M 200,328 L 200,365 M 232,328 L 238,363" stroke={INK} strokeWidth="3.2" />
          <path d="M 142,346 L 258,346" stroke="#d8b99e" strokeWidth="3.5" opacity="0.7" />
        </g>
      );
    default:
      // Default sky-blue shorts
      return (
        <path
          d="M 148,328 L 252,328 L 248,362 L 208,362 L 200,348 L 192,362 L 152,362 Z"
          fill="#8ecae6"
          stroke={INK}
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
      );
  }
}

function OverallsBib() {
  return (
    <g>
      <rect x="166" y="256" width="10" height="44" rx="3" fill="#6495ed" stroke={INK} strokeWidth="3.6" />
      <rect x="224" y="256" width="10" height="44" rx="3" fill="#6495ed" stroke={INK} strokeWidth="3.6" />
      <path d="M 164,292 L 236,292 L 248,332 L 152,332 Z" fill="#6495ed" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <circle cx="171" cy="298" r="3" fill="#ffd43b" />
      <circle cx="229" cy="298" r="3" fill="#ffd43b" />
      <rect x="184" y="304" width="32" height="18" rx="4" fill="#4f7fd8" stroke={INK} strokeWidth="3" />
    </g>
  );
}

function ShoesLayer({ shoesId }: { shoesId: string }) {
  const sneakerPair = (upper: string, sole = '#ffffff') => (
    <g>
      {/* White crew socks */}
      <rect x="161" y="376" width="26" height="14" fill="#ffffff" stroke={INK} strokeWidth="3.8" />
      <rect x="213" y="376" width="26" height="14" fill="#ffffff" stroke={INK} strokeWidth="3.8" />
      {/* Left & Right shoes */}
      <path d="M 148,408 C 148,390 162,384 190,386 L 192,408 C 178,413 158,413 148,408 Z" fill={upper} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M 148,405 Q 170,411 192,406" fill="none" stroke={sole} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 252,408 C 252,390 238,384 210,386 L 208,408 C 222,413 242,413 252,408 Z" fill={upper} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M 252,405 Q 230,411 208,406" fill="none" stroke={sole} strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );

  switch (shoesId) {
    case 'shoe_converse_red':
      return sneakerPair('#ff6b6b');
    case 'shoe_sneakers_pink':
      return sneakerPair('#ffa8c2');
    case 'shoe_loafers_brown':
      return sneakerPair('#7f4f24', '#582f0e');
    case 'shoe_cyber_kicks':
      return sneakerPair('#2b3044', '#63e6be');
    case 'shoe_rainboots_yellow':
      return (
        <g>
          <path d="M 158,372 L 190,372 L 192,409 C 176,413 154,413 146,407 C 146,394 156,392 158,386 Z" fill="#ffd43b" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <path d="M 242,372 L 210,372 L 208,409 C 224,413 246,413 254,407 C 254,394 244,392 242,386 Z" fill="#ffd43b" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
        </g>
      );
    default:
      return sneakerPair('#74c0fc');
  }
}

/* ==================== HAND-GRIP SANDWICH (7종) ==================== */

function HandGripSandwich({ handId, sleeve }: { handId: string; sleeve: SleeveSpec }) {
  // 1. Bent Right Arm & Matching Sleeve coming forward to grip point (258, 294)
  // 2. Held Prop passing through palm
  // 3. Cute Overlapping Front Fingers wrapping around the prop!
  return (
    <g>
      {/* Bent Right Arm + Matching Outfit Sleeve */}
      <path
        d="M 246,258 C 266,268 278,288 270,304 C 264,312 248,308 242,296"
        fill={sleeve.short ? SKIN : sleeve.fill}
        stroke={INK}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {sleeve.short && (
        <path
          d="M 246,256 C 260,264 268,274 269,284 L 248,288 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      )}

      {/* Prop Body */}
      <HeldPropGraphic handId={handId} />

      {/* Overlapping Front Fingers genuinely gripping the prop! */}
      <g fill={SKIN} stroke={INK} strokeWidth="3.6" strokeLinejoin="round">
        <rect x="248" y="286" width="18" height="10" rx="5" />
        <rect x="249" y="294" width="17" height="10" rx="5" />
      </g>
    </g>
  );
}

function HeldPropGraphic({ handId }: { handId: string }) {
  switch (handId) {
    case 'hand_coffee':
      return (
        <g transform="rotate(-4 256 290)">
          {/* Straw */}
          <line x1="258" y1="244" x2="255" y2="274" stroke="#74c0fc" strokeWidth="5" strokeLinecap="round" />
          {/* Clear cup + iced coffee */}
          <path d="M 240,270 L 272,270 L 268,314 L 244,314 Z" fill="#e6f4ff" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 242,280 L 270,280 L 267,312 L 245,312 Z" fill="#9c6644" />
          <rect x="247" y="283" width="7" height="7" rx="1.5" fill="#ffffff" opacity="0.7" />
          <rect x="257" y="286" width="7" height="7" rx="1.5" fill="#ffffff" opacity="0.7" />
          {/* Dome lid */}
          <path d="M 238,270 C 238,255 274,255 274,270 Z" fill="#ffffff" opacity="0.85" stroke={INK} strokeWidth="3.8" />
        </g>
      );
    case 'hand_bungeoppang':
      return (
        <g transform="rotate(6 258 292)">
          {/* Golden fish pastry peeking out */}
          <ellipse cx="258" cy="268" rx="17" ry="13" fill="#f59f00" stroke={INK} strokeWidth="3.8" />
          <circle cx="252" cy="264" r="2.2" fill={INK} />
          {/* Kraft paper bag */}
          <path d="M 240,274 L 276,274 L 272,312 L 244,312 Z" fill="#f3d9b1" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      );
    case 'hand_laptop':
      return (
        <g transform="rotate(-5 262 288)">
          {/* Screen */}
          <rect x="236" y="246" width="54" height="38" rx="5" fill="#d0bfff" stroke={INK} strokeWidth="3.8" />
          <rect x="241" y="251" width="44" height="28" rx="3" fill="#f8f0fc" />
          <circle cx="263" cy="265" r="4" fill="#b197fc" />
          {/* Keyboard base */}
          <path d="M 226,284 L 286,284 L 296,294 L 234,294 Z" fill="#b197fc" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      );
    case 'hand_keyboard':
      return (
        <g transform="rotate(-18 264 288)">
          <rect x="228" y="272" width="68" height="28" rx="6" fill="#e7f5ff" stroke={INK} strokeWidth="3.8" />
          <rect x="234" y="278" width="10" height="7" rx="1.5" fill="#ff8fab" />
          <rect x="247" y="278" width="10" height="7" rx="1.5" fill="#ffd43b" />
          <rect x="260" y="278" width="10" height="7" rx="1.5" fill="#63e6be" />
          <rect x="273" y="278" width="16" height="7" rx="1.5" fill="#74c0fc" />
          <rect x="238" y="288" width="46" height="6" rx="1.5" fill="#ffffff" />
        </g>
      );
    case 'hand_wand':
      return (
        <g transform="rotate(16 258 292)">
          <rect x="255" y="236" width="7" height="78" rx="3.5" fill="#ffa8c2" stroke={INK} strokeWidth="3.6" />
          {/* Winglets */}
          <ellipse cx="242" cy="236" rx="11" ry="6" fill="#ffffff" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="275" cy="236" rx="11" ry="6" fill="#ffffff" stroke={INK} strokeWidth="3.2" />
          {/* Star topper */}
          <path
            d="M 258,214 L 264,227 L 278,229 L 267,238 L 270,252 L 258,245 L 246,252 L 249,238 L 238,229 L 252,227 Z"
            fill="#ffd43b"
            stroke={INK}
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'hand_sword':
      return (
        <g transform="rotate(34 258 294)">
          {/* Glowing crystal blade */}
          <path
            d="M 258,204 L 270,224 L 268,278 L 248,278 L 246,224 Z"
            fill="#63e6be"
            stroke={INK}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <line x1="258" y1="210" x2="258" y2="276" stroke="#c3fae8" strokeWidth="4" />
          {/* Golden crossguard & grip */}
          <path d="M 238,278 L 278,278 L 272,286 L 244,286 Z" fill="#ffd43b" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <rect x="254" y="286" width="8" height="28" rx="3" fill="#8c583a" stroke={INK} strokeWidth="3.6" />
        </g>
      );
    default:
      return null;
  }
}
