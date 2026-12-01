import { useId } from 'react';
import { DEFAULT_EQUIPPED, ITEM_BY_ID } from '../utils/petWardrobe';
import type { EquippedWardrobe, HatFitMode, WardrobeItem } from '../utils/petWardrobe';

const INK = '#462c22';
const SKIN_LIGHT = '#fff2e7';
const SKIN = '#ffe5d2';
const SKIN_SHADE = '#f2c4a8';

interface HairPalette {
  top: string;
  main: string;
  shade: string;
  hi: string;
  style: 'bob' | 'short' | 'comma' | 'wave' | 'wolf' | 'long';
}

const HAIR_MAP: Record<string, HairPalette> = {
  hair_brown_bob: { top: '#a46948', main: '#8a5336', shade: '#693c24', hi: '#c58c6a', style: 'bob' },
  hair_black_short: { top: '#46495a', main: '#303340', shade: '#1e202a', hi: '#6b7087', style: 'short' },
  hair_choco_comma: { top: '#80523c', main: '#673f2d', shade: '#4b2b1d', hi: '#a6725a', style: 'comma' },
  hair_pink_wave: { top: '#ffd1df', main: '#ffb5c8', shade: '#e88ea8', hi: '#ffeef4', style: 'wave' },
  hair_blonde_bob: { top: '#ffe28c', main: '#f4c864', shade: '#d4a13b', hi: '#fff3c4', style: 'bob' },
  hair_mint_wolf: { top: '#8ee8d7', main: '#6ad0be', shade: '#48ab99', hi: '#c2f7ec', style: 'wolf' },
  hair_lavender_long: { top: '#c8b3ff', main: '#aa90fa', shade: '#8467dd', hi: '#e6dcff', style: 'long' },
};

interface SleeveSpec {
  fill: string;
  shade: string;
  cuff: string;
  short?: boolean;
  stripe?: string;
}

function getSleeveSpec(topId: string): SleeveSpec {
  switch (topId) {
    case 'top_white_tee':
      return { fill: '#ffffff', shade: '#e9eef4', cuff: '#e9eef4', short: true };
    case 'top_striped':
      return { fill: '#ffffff', shade: '#e7f1fa', cuff: '#339af0', stripe: '#4dabf7' };
    case 'top_hoodie_gray':
      return { fill: '#cbcdd4', shade: '#b3b7c2', cuff: '#a7acb8' };
    case 'top_hoodie_pink':
      return { fill: '#ffc8d8', shade: '#f3adc2', cuff: '#ffa6c1' };
    case 'top_sweat_navy':
      return { fill: '#3f61de', shade: '#2f4ec2', cuff: '#2843ab' };
    case 'top_cardigan':
      return { fill: '#fff3c4', shade: '#f2df9e', cuff: '#ffe066' };
    case 'top_campus_vest':
      return { fill: '#ffffff', shade: '#eceff4', cuff: '#f1f3f5' };
    case 'top_check_shirt':
      return { fill: '#ff9975', shade: '#e87c56', cuff: '#de6b43' };
    case 'top_varsity':
      return { fill: '#ffffff', shade: '#e6edf5', cuff: '#15aabf' };
    case 'top_frog_coat':
      return { fill: '#98edb6', shade: '#78d699', cuff: '#60ca84' };
    case 'top_wizard_robe':
      return { fill: '#b89eff', shade: '#9b7ef0', cuff: '#ffd43b' };
    case 'top_space_suit':
      return { fill: '#f5f9ff', shade: '#ddebfb', cuff: '#74c0fc' };
    case 'top_cyber_jacket':
      return { fill: '#2c3347', shade: '#1e2434', cuff: '#72efd2' };
    default:
      return { fill: '#ffffff', shade: '#e9eef4', cuff: '#e9eef4', short: true };
  }
}

/**
 * 2.3-Head-Tall Korean Pastel Chibi Paper-Doll Rig matching `chibi_mix_match_showcase` 1:1:
 * - Head Y = 68..214 (smooth peach-oval jaw, NO boxy corners)
 * - Body + Legs + Shoes Y = 216..420 (true 2.3-head proportions with plush sleeves & longer torso/legs)
 * - Open-bottom Korean chibi eyes (soft side sclera under arched lashes, NO bug-eye white circle ring)
 * - Generous fluffy hair volume, seamless frog hood, plush 3D wizard hat brim, and bold statement props
 */
export function ChibiPaperDoll({ equipped }: { equipped: EquippedWardrobe }) {
  const uid = useId().replace(/:/g, '');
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
      <SharedDefs uid={uid} hair={hair} />

      {/* Ground shadow */}
      <ellipse cx="200" cy="422" rx="74" ry="11" fill="rgba(85, 58, 46, 0.13)" />

      {/* Back cape for wizard robe */}
      {equipped.top === 'top_wizard_robe' && (
        <path
          d="M 138,228 C 112,276 102,336 114,374 C 162,388 238,388 286,374 C 298,336 288,276 262,228 Z"
          fill="#845ef7"
          stroke={INK}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      )}

      {/* Back rim of plush wizard hat (drawn BEHIND head & hair!) */}
      {equipped.hat === 'hat_wizard' && (
        <ellipse
          cx="200"
          cy="115"
          rx="116"
          ry="28"
          fill="#8e72e8"
          stroke={INK}
          strokeWidth="4.2"
        />
      )}

      {/* L1: Fluffy Back Hair (hidden inside closed hoods/helmets!) */}
      {fitMode !== 'full_hood' && <HairBack hair={hair} />}

      {/* L2: Base Legs + Plush Left Arm + (if not holding prop) Plush Right Arm */}
      <LegsBase uid={uid} />
      <LeftArm sleeve={sleeve} />
      {!holdingProp && <RightArmIdle sleeve={sleeve} />}

      {/* L3: Shoes, Bottoms & Tops */}
      <ShoesLayer shoesId={equipped.shoes} />
      <BottomLayer bottomId={equipped.bottom} />
      <TopLayer topId={equipped.top} />
      {equipped.bottom === 'bot_overalls' && <OverallsBib />}

      {/* L4: Smooth Peach-Oval Chibi Head */}
      <HeadBase uid={uid} />

      {/* L5: Authentic Korean Chibi Eyes/Mouth + Face Accessories */}
      <ExpressionLayer exprId={equipped.expr} uid={uid} />
      <FaceAccLayer faceId={equipped.face} uid={uid} />

      {/* L6: Bangs & Lush Cheek Locks */}
      <g
        clipPath={
          fitMode === 'full_hood'
            ? `url(#hood-open-${uid})`
            : fitMode === 'cap_brim'
              ? `url(#bangs-hat-${uid})`
              : undefined
        }
      >
        <HairBangs
          hair={hair}
          uid={uid}
          hideSides={fitMode === 'full_hood'}
          showFringe={fitMode === 'cap_brim' || fitMode === 'full_hood'}
        />
      </g>

      {/* L7: Fluffy Top Hair Crown Dome */}
      {fitMode !== 'cap_brim' && fitMode !== 'full_hood' && <HairCrown hair={hair} uid={uid} />}

      {/* L8: Contour-Fitted Headwear */}
      <HatLayer hatId={equipped.hat} />

      {/* L9: Hand-Grip Sandwich (Plush Bent Arm -> Statement Prop -> Curled Gripping Fingers!) */}
      {holdingProp && <HandGripSandwich handId={equipped.hand} sleeve={sleeve} />}
    </svg>
  );
}

/**
 * Isolated close-up SVG thumbnail for each of the 73 shop items.
 */
export function AvatarItemThumb({ item }: { item: WardrobeItem }) {
  const uid = useId().replace(/:/g, '');
  const hair = HAIR_MAP[item.id] ?? HAIR_MAP.hair_brown_bob;

  if (item.slot === 'bg') {
    return <div style={{ width: '100%', height: '100%', background: item.bgStyle ?? item.accent }} />;
  }

  if (item.id.endsWith('_none')) {
    return (
      <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
        <circle cx="40" cy="40" r="20" fill="none" stroke="#adb5bd" strokeWidth="3.2" strokeDasharray="5 4" />
        <path d="M 32,32 L 48,48 M 48,32 L 32,48" stroke="#868e96" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  const viewBoxBySlot: Record<string, string> = {
    top: '102 208 196 144',
    bottom: '124 304 152 108',
    shoes: '126 364 148 72',
    hair: '78 40 244 212',
    expr: '116 106 168 114',
    hat: '72 22 256 218',
    face: '112 118 176 96',
    hand: '176 164 184 188',
  };

  const sampleEquipped: EquippedWardrobe = { ...DEFAULT_EQUIPPED, [item.slot]: item.id };

  return (
    <svg viewBox={viewBoxBySlot[item.slot] ?? '0 0 400 440'} width="100%" height="100%" aria-hidden="true">
      <SharedDefs uid={uid} hair={hair} />
      {item.slot === 'top' && (
        <>
          <LeftArm sleeve={getSleeveSpec(item.id)} />
          <RightArmIdle sleeve={getSleeveSpec(item.id)} />
          <TopLayer topId={item.id} />
        </>
      )}
      {item.slot === 'bottom' && (
        <>
          <LegsBase uid={uid} />
          <BottomLayer bottomId={item.id} />
          {item.id === 'bot_overalls' && <OverallsBib />}
        </>
      )}
      {item.slot === 'shoes' && (
        <>
          <LegsBase uid={uid} />
          <ShoesLayer shoesId={item.id} />
        </>
      )}
      {item.slot === 'expr' && (
        <>
          <HeadBase uid={uid} />
          <ExpressionLayer exprId={item.id} uid={uid} />
        </>
      )}
      {item.slot === 'face' && (
        <>
          <HeadBase uid={uid} />
          <ExpressionLayer exprId="expr_smile" uid={uid} />
          <FaceAccLayer faceId={item.id} uid={uid} />
        </>
      )}
      {item.slot === 'hair' && (
        <>
          <HairBack hair={hair} />
          <HeadBase uid={uid} />
          <HairBangs hair={hair} uid={uid} hideSides={false} showFringe={false} />
          <HairCrown hair={hair} uid={uid} />
        </>
      )}
      {item.slot === 'hat' && (
        <>
          {item.id === 'hat_wizard' && (
            <ellipse cx="200" cy="115" rx="116" ry="28" fill="#8e72e8" stroke={INK} strokeWidth="4.2" />
          )}
          <HeadBase uid={uid} opacity={0.32} />
          <HatLayer hatId={item.id} />
        </>
      )}
      {item.slot === 'hand' && (
        <HandGripSandwich handId={sampleEquipped.hand} sleeve={getSleeveSpec('top_hoodie_gray')} />
      )}
    </svg>
  );
}

/* ==================== GRADIENTS & CLIP PATHS ==================== */

function SharedDefs({ uid, hair }: { uid: string; hair: HairPalette }) {
  return (
    <defs>
      <linearGradient id={`skin-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={SKIN_LIGHT} />
        <stop offset="72%" stopColor={SKIN} />
        <stop offset="100%" stopColor="#fad3b8" />
      </linearGradient>
      <radialGradient id={`cheek-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ff8da6" stopOpacity="0.58" />
        <stop offset="65%" stopColor="#ffa5b9" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#ffa5b9" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`iris-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#2e1912" />
        <stop offset="50%" stopColor="#633a2a" />
        <stop offset="100%" stopColor="#bd7c56" />
      </linearGradient>
      <linearGradient id={`hair-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={hair.top} />
        <stop offset="65%" stopColor={hair.main} />
        <stop offset="100%" stopColor={hair.shade} />
      </linearGradient>
      <linearGradient id={`visor-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#63e6be" stopOpacity="0.82" />
        <stop offset="52%" stopColor="#74c0fc" stopOpacity="0.76" />
        <stop offset="100%" stopColor="#ff8fab" stopOpacity="0.85" />
      </linearGradient>
      <clipPath id={`bangs-hat-${uid}`}>
        <path d="M 92,114 Q 200,100 308,114 L 316,240 L 84,240 Z" />
      </clipPath>
      <clipPath id={`hood-open-${uid}`}>
        <ellipse cx="200" cy="158" rx="70" ry="56" />
      </clipPath>
    </defs>
  );
}

/* ==================== ANATOMICAL BASE LAYERS (2.3-HEAD RATIO) ==================== */

function HeadBase({ uid, opacity = 1 }: { uid: string; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {/* Graceful chibi neck + chin shadow */}
      <path
        d="M 186,206 L 183,234 Q 200,244 217,234 L 214,206 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M 186,210 Q 200,223 214,210 L 215,222 Q 200,230 185,222 Z" fill={SKIN_SHADE} />

      {/* Cute rounded ears */}
      <ellipse cx="120" cy="164" rx="14" ry="17" fill={SKIN} stroke={INK} strokeWidth="4.1" />
      <ellipse cx="121" cy="165" rx="6.5" ry="8.5" fill="#f5bda4" opacity="0.65" />
      <path d="M 117,160 Q 123,164 118,171" fill="none" stroke="#cf9276" strokeWidth="2.6" strokeLinecap="round" />

      <ellipse cx="280" cy="164" rx="14" ry="17" fill={SKIN} stroke={INK} strokeWidth="4.1" />
      <ellipse cx="279" cy="165" rx="6.5" ry="8.5" fill="#f5bda4" opacity="0.65" />
      <path d="M 283,160 Q 277,164 282,171" fill="none" stroke="#cf9276" strokeWidth="2.6" strokeLinecap="round" />

      {/* Smooth peach-oval chibi head (NO boxy jaw corners!) */}
      <path
        d="M 200,68 C 250,68 278,104 278,152 C 278,192 246,216 200,216 C 154,216 122,192 122,152 C 122,104 150,68 200,68 Z"
        fill={`url(#skin-${uid})`}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />

      {/* Soft cel-shadow cast under bangs */}
      <path d="M 126,128 Q 200,144 274,128 L 274,112 L 126,112 Z" fill={SKIN_SHADE} opacity="0.45" />

      {/* Soft radial peach cheeks + 3 delicate diagonal blush strokes (///) */}
      <ellipse cx="146" cy="180" rx="22" ry="13" fill={`url(#cheek-${uid})`} />
      <ellipse cx="254" cy="180" rx="22" ry="13" fill={`url(#cheek-${uid})`} />
      <g stroke="#e87a90" strokeWidth="2" strokeLinecap="round" opacity="0.62">
        <path d="M 139,179 L 136,184 M 145,179 L 142,184 M 151,179 L 148,184" />
        <path d="M 251,179 L 248,184 M 257,179 L 254,184 M 263,179 L 260,184" />
      </g>

      {/* Tiny cute nose */}
      <ellipse cx="200" cy="172" rx="2.2" ry="1.5" fill="#ce9175" />
    </g>
  );
}

function LegsBase({ uid }: { uid: string }) {
  return (
    <g>
      <path
        d="M 157,320 L 189,320 L 186,396 L 160,396 Z"
        fill={`url(#skin-${uid})`}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M 211,320 L 243,320 L 240,396 L 214,396 Z"
        fill={`url(#skin-${uid})`}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <rect x="160" y="352" width="26" height="9" fill={SKIN_SHADE} opacity="0.52" />
      <rect x="214" y="352" width="26" height="9" fill={SKIN_SHADE} opacity="0.52" />
      <ellipse cx="173" cy="370" rx="6.5" ry="4" fill="#f4b69d" opacity="0.6" />
      <ellipse cx="227" cy="370" rx="6.5" ry="4" fill="#f4b69d" opacity="0.6" />
    </g>
  );
}

function LeftArm({ sleeve }: { sleeve: SleeveSpec }) {
  return (
    <g>
      {/* Cute sculpted chibi hand */}
      <path
        d="M 148,234 C 128,256 116,286 112,312 C 109,322 117,329 125,326 C 130,324 134,319 136,314 C 139,319 145,317 145,310 L 158,266 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4.1"
        strokeLinejoin="round"
      />
      {sleeve.short ? (
        <path
          d="M 150,231 C 134,244 124,262 120,278 L 147,287 L 160,256 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      ) : (
        <g>
          {/* Plush puffy sleeve matching proposal */}
          <path
            d="M 150,231 C 128,250 115,278 111,305 L 140,313 C 146,294 154,274 161,256 Z"
            fill={sleeve.fill}
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path d="M 140,311 L 160,258 L 152,254 L 133,308 Z" fill={sleeve.shade} opacity="0.6" />
          {sleeve.stripe && <path d="M 123,272 L 149,281 M 118,288 L 144,297" stroke={sleeve.stripe} strokeWidth="4.2" />}
          <path d="M 112,302 L 140,310" stroke={sleeve.cuff} strokeWidth="5.8" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function RightArmIdle({ sleeve }: { sleeve: SleeveSpec }) {
  return (
    <g>
      <path
        d="M 252,234 C 272,256 284,286 288,312 C 291,322 283,329 275,326 C 270,324 266,319 264,314 C 261,319 255,317 255,310 L 242,266 Z"
        fill={SKIN}
        stroke={INK}
        strokeWidth="4.1"
        strokeLinejoin="round"
      />
      {sleeve.short ? (
        <path
          d="M 250,231 C 266,244 276,262 280,278 L 253,287 L 240,256 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      ) : (
        <g>
          <path
            d="M 250,231 C 272,250 285,278 289,305 L 260,313 C 254,294 246,274 239,256 Z"
            fill={sleeve.fill}
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path d="M 260,311 L 240,258 L 248,254 L 267,308 Z" fill={sleeve.shade} opacity="0.6" />
          {sleeve.stripe && <path d="M 277,272 L 251,281 M 282,288 L 256,297" stroke={sleeve.stripe} strokeWidth="4.2" />}
          <path d="M 288,302 L 260,310" stroke={sleeve.cuff} strokeWidth="5.8" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/* ==================== LUSH VOLUMINOUS 3-PART HAIR ==================== */

function HairBack({ hair }: { hair: HairPalette }) {
  if (hair.style === 'short' || hair.style === 'comma') {
    return (
      <path
        d="M 108,142 C 102,178 108,206 126,220 L 274,220 C 292,206 298,178 292,142 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
    );
  }
  if (hair.style === 'long') {
    return (
      <path
        d="M 98,132 C 80,188 78,266 96,322 C 106,316 114,308 116,326 C 128,330 142,322 148,310 L 252,310 C 258,322 272,330 284,326 C 286,308 294,316 304,322 C 322,266 320,188 302,132 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
    );
  }
  if (hair.style === 'wave' || hair.style === 'wolf') {
    // Lush cascading S-wave curls past the shoulders like proposal #4!
    return (
      <path
        d="M 98,132 C 80,166 88,196 82,222 C 76,244 88,266 108,268 C 104,278 118,284 134,274 L 266,274 C 282,284 296,278 292,268 C 312,266 324,244 318,222 C 312,196 320,166 302,132 Z"
        fill={hair.shade}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
    );
  }
  // Fluffy rounded C-curl bob matching proposal #2 & #3!
  return (
    <path
      d="M 100,132 C 88,174 92,214 108,232 C 118,242 134,240 148,232 L 252,232 C 266,240 282,242 292,232 C 308,214 312,174 300,132 Z"
      fill={hair.shade}
      stroke={INK}
      strokeWidth="4.2"
      strokeLinejoin="round"
    />
  );
}

const BANGS_LOWER =
  'C 278,136 266,148 254,142 C 246,128 240,118 234,114 C 236,134 226,148 210,150 C 202,140 196,126 192,114 C 190,136 180,148 164,148 C 156,138 152,126 150,116 C 142,134 132,144 120,146 C 114,140 108,132 104,126';

function HairBangs({
  hair,
  uid,
  hideSides,
  showFringe,
}: {
  hair: HairPalette;
  uid: string;
  hideSides: boolean;
  showFringe: boolean;
}) {
  return (
    <g>
      {!hideSides && hair.style !== 'short' && (
        <g>
          {hair.style === 'wave' || hair.style === 'long' ? (
            <>
              <path
                d="M 110,104 C 92,148 92,198 104,246 C 118,248 125,232 124,204 C 123,176 126,140 124,104 Z"
                fill={`url(#hair-${uid})`}
                stroke={INK}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M 290,104 C 308,148 308,198 296,246 C 282,248 275,232 276,204 C 277,176 274,140 276,104 Z"
                fill={`url(#hair-${uid})`}
                stroke={INK}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <path
                d="M 108,116 C 96,154 98,196 118,224 C 126,214 126,192 126,164 C 126,146 122,130 108,116 Z"
                fill={`url(#hair-${uid})`}
                stroke={INK}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M 292,116 C 304,154 302,196 282,224 C 274,214 274,192 274,164 C 274,146 278,130 292,116 Z"
                fill={`url(#hair-${uid})`}
                stroke={INK}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </>
          )}
        </g>
      )}
      {showFringe && (
        <g>
          <path
            d={`M 104,94 L 296,94 L 296,126 ${BANGS_LOWER} Z`}
            fill={`url(#hair-${uid})`}
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M 174,104 Q 176,126 170,142 M 214,104 Q 218,126 212,144"
            fill="none"
            stroke={hair.shade}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.6"
          />
        </g>
      )}
    </g>
  );
}

function HairCrown({ hair, uid }: { hair: HairPalette; uid: string }) {
  return (
    <g>
      {/* Generous fluffy hair crown dome matching proposal head volume! */}
      <path
        d={`M 104,126 C 96,76 138,48 200,48 C 262,48 304,76 296,126 ${BANGS_LOWER} Z`}
        fill={`url(#hair-${uid})`}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M 198,50 Q 193,74 196,100 M 174,100 Q 176,126 170,142 M 215,100 Q 219,126 212,144"
        fill="none"
        stroke={hair.shade}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.58"
      />
      <ellipse cx="148" cy="88" rx="16" ry="7" transform="rotate(-24 148 88)" fill={hair.hi} opacity="0.82" />
      <circle cx="172" cy="79" r="5" fill={hair.hi} opacity="0.82" />
      <ellipse cx="248" cy="86" rx="14" ry="6" transform="rotate(24 248 86)" fill={hair.hi} opacity="0.72" />
      <circle cx="228" cy="79" r="4" fill={hair.hi} opacity="0.72" />
    </g>
  );
}

/* ==================== AUTHENTIC KOREAN CHIBI EYES & EXPRESSIONS (8종) ==================== */

function ExpressionLayer({ exprId, uid }: { exprId: string; uid: string }) {
  const brows = (
    <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
      <path d="M 149,138 Q 161,133 173,137" />
      <path d="M 227,137 Q 239,133 251,138" />
    </g>
  );

  switch (exprId) {
    case 'expr_happy':
      return (
        <g>
          {brows}
          <ProposalEye cx={162} cy={162} side="left" uid={uid} />
          <ProposalEye cx={238} cy={162} side="right" uid={uid} />
          <path
            d="M 187,183 Q 200,181 213,183 C 213,199 187,199 187,183 Z"
            fill="#ff7b8b"
            stroke={INK}
            strokeWidth="3.3"
            strokeLinejoin="round"
          />
          <path d="M 192,191 Q 200,196 208,191" fill="none" stroke="#ffd0d7" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'expr_star':
      return (
        <g>
          <g fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round">
            <path d="M 148,136 L 174,141" />
            <path d="M 252,136 L 226,141" />
          </g>
          <ProposalEye cx={162} cy={162} side="left" uid={uid} star />
          <ProposalEye cx={238} cy={162} side="right" uid={uid} star />
          <path d="M 191,185 Q 200,192 209,185" fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
        </g>
      );
    case 'expr_wink':
      return (
        <g>
          {brows}
          <ProposalEye cx={162} cy={162} side="left" uid={uid} />
          <path d="M 223,164 Q 238,150 254,163" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M 250,160 L 258,156" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 190,185 Q 200,193 210,185" fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
        </g>
      );
    case 'expr_cat':
      return (
        <g>
          {brows}
          <ProposalEye cx={162} cy={162} side="left" uid={uid} />
          <ProposalEye cx={238} cy={162} side="right" uid={uid} />
          <path
            d="M 188,186 Q 194,193 200,186 Q 206,193 212,186"
            fill="none"
            stroke={INK}
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'expr_sleepy':
      return (
        <g>
          {brows}
          <path d="M 146,163 Q 162,171 178,163" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M 146,163 L 141,167 M 156,167 L 154,172" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 222,163 Q 238,171 254,163" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M 254,163 L 259,167 M 244,167 L 246,172" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="200" cy="188" rx="4.4" ry="3.5" fill="#ff9eb5" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'expr_cool':
      return (
        <g>
          <path d="M 148,142 L 175,140" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
          <path d="M 225,140 L 252,142" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
          <ProposalEye cx={162} cy={163} side="left" uid={uid} halfLid />
          <ProposalEye cx={238} cy={163} side="right" uid={uid} halfLid />
          <path d="M 192,188 Q 203,191 211,184" fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
        </g>
      );
    case 'expr_heart':
      return (
        <g>
          {brows}
          <ProposalEye cx={162} cy={162} side="left" uid={uid} heart />
          <ProposalEye cx={238} cy={162} side="right" uid={uid} heart />
          <path d="M 190,185 Q 200,194 210,185" fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          {brows}
          <ProposalEye cx={162} cy={162} side="left" uid={uid} />
          <ProposalEye cx={238} cy={162} side="right" uid={uid} />
          <path d="M 191,185 Q 200,192 209,185" fill="none" stroke={INK} strokeWidth="3.3" strokeLinecap="round" />
        </g>
      );
  }
}

function ProposalEye({
  cx,
  cy,
  side,
  uid,
  star,
  heart,
  halfLid,
}: {
  cx: number;
  cy: number;
  side: 'left' | 'right';
  uid: string;
  star?: boolean;
  heart?: boolean;
  halfLid?: boolean;
}) {
  const dir = side === 'left' ? -1 : 1;
  return (
    <g>
      {/* Delicate eyelid crease */}
      <path
        d={`M ${cx - 10},${cy - 19} Q ${cx},${cy - 22} ${cx + 10},${cy - 19}`}
        fill="none"
        stroke="#be8970"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Soft side sclera ONLY under upper lash (NO bottom white circle ring!) */}
      <path
        d={`M ${cx - 16},${cy + 2} C ${cx - 16},${cy - 16} ${cx + 16},${cy - 16} ${cx + 16},${cy + 2} Q ${cx},${cy + 12} ${cx - 16},${cy + 2} Z`}
        fill="#ffffff"
      />
      {/* Warm 3-tone espresso-amber iris */}
      <ellipse cx={cx} cy={cy + 1} rx="13.2" ry="15" fill={`url(#iris-${uid})`} />
      <path
        d={`M ${cx - 9.5},${cy + 5} Q ${cx},${cy + 15} ${cx + 9.5},${cy + 5} Q ${cx},${cy + 11} ${cx - 9.5},${cy + 5} Z`}
        fill="#d9966c"
        opacity="0.72"
      />
      <ellipse cx={cx} cy={cy + 1} rx="6.2" ry="7.6" fill="#22120d" />

      {star ? (
        <path
          d={`M ${cx},${cy - 7.5} L ${cx + 2.6},${cy - 2.6} L ${cx + 8},${cy} L ${cx + 2.6},${cy + 2.6} L ${cx},${cy + 8} L ${cx - 2.6},${cy + 2.6} L ${cx - 8},${cy} L ${cx - 2.6},${cy - 2.6} Z`}
          fill="#ffe066"
        />
      ) : heart ? (
        <path
          d={`M ${cx},${cy + 6.5} C ${cx - 9},${cy + 1} ${cx - 9},${cy - 6} ${cx - 4},${cy - 6} C ${cx - 1},${cy - 6} ${cx},${cy - 3} ${cx},${cy - 3} C ${cx},${cy - 3} ${cx + 1},${cy - 6} ${cx + 4},${cy - 6} C ${cx + 9},${cy - 6} ${cx + 9},${cy + 1} ${cx},${cy + 6.5} Z`}
          fill="#ff9ebb"
        />
      ) : (
        <>
          <ellipse cx={cx - 4.4} cy={cy - 5} rx="4.5" ry="5" transform={`rotate(-15 ${cx - 4.4} ${cy - 5})`} fill="#ffffff" />
          <circle cx={cx + 4.8} cy={cy + 5.8} r="2.1" fill="#ffffff" opacity="0.92" />
        </>
      )}

      {halfLid && (
        <path
          d={`M ${cx - 16},${cy - 3} L ${cx + 16},${cy - 3} A 16,13 0 0 0 ${cx - 16},${cy - 3} Z`}
          fill={SKIN}
          stroke={INK}
          strokeWidth="3.2"
        />
      )}

      {/* Thick expressive upper eyelash arch + cute outer lash flick */}
      <path
        d={`M ${cx - 15.5 * dir},${cy - 3} C ${cx - 10 * dir},${cy - 19} ${cx + 10 * dir},${cy - 19} ${cx + 16.5 * dir},${cy - 2}`}
        fill="none"
        stroke={INK}
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <path
        d={`M ${cx + 14.5 * dir},${cy - 6} L ${cx + 20.5 * dir},${cy - 10} M ${cx + 15.5 * dir},${cy - 1} L ${cx + 20 * dir},${cy - 2}`}
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

/* ==================== FACE ACCESSORIES (7종) ==================== */

function FaceAccLayer({ faceId, uid }: { faceId: string; uid: string }) {
  switch (faceId) {
    case 'face_blush':
      return (
        <g>
          <ellipse cx="144" cy="180" rx="20" ry="12" fill="#ff8fab" opacity="0.46" />
          <ellipse cx="256" cy="180" rx="20" ry="12" fill="#ff8fab" opacity="0.46" />
          <path d="M 130,170 L 132,175 L 137,176 L 133,179 L 134,184 L 130,181 L 126,184 L 127,179 L 123,176 L 128,175 Z" fill="#ffd43b" />
          <path d="M 270,170 L 272,175 L 277,176 L 273,179 L 274,184 L 270,181 L 266,184 L 267,179 L 263,176 L 268,175 Z" fill="#ffd43b" />
        </g>
      );
    case 'face_bandaid':
      return (
        <g transform="rotate(-7 200 172)">
          <rect x="187" y="165" width="26" height="11" rx="4.5" fill="#fff4e6" stroke={INK} strokeWidth="2.6" />
          <rect x="195" y="167" width="10" height="7" rx="1.8" fill="#ffd8a8" />
        </g>
      );
    case 'face_round_glasses':
      return (
        <g>
          <line x1="122" y1="159" x2="139" y2="161" stroke="#7f4f24" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="261" y1="161" x2="278" y2="159" stroke="#7f4f24" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="162" cy="162" r="22.5" fill="rgba(255, 255, 255, 0.14)" stroke="#7f4f24" strokeWidth="3.6" />
          <circle cx="238" cy="162" r="22.5" fill="rgba(255, 255, 255, 0.14)" stroke="#7f4f24" strokeWidth="3.6" />
          <path d="M 184.5,162 Q 200,156 215.5,162" fill="none" stroke="#7f4f24" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M 148,149 L 157,144 M 224,149 L 233,144" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity="0.82" />
        </g>
      );
    case 'face_horn_glasses':
      return (
        <g>
          <line x1="122" y1="157" x2="137" y2="158" stroke="#2d1e19" strokeWidth="4" strokeLinecap="round" />
          <line x1="263" y1="158" x2="278" y2="157" stroke="#2d1e19" strokeWidth="4" strokeLinecap="round" />
          <rect x="137" y="144" width="48" height="35" rx="10" fill="rgba(255,255,255,0.14)" stroke="#2d1e19" strokeWidth="4.8" />
          <rect x="215" y="144" width="48" height="35" rx="10" fill="rgba(255,255,255,0.14)" stroke="#2d1e19" strokeWidth="4.8" />
          <path d="M 185,157 L 215,157" stroke="#2d1e19" strokeWidth="4.8" />
        </g>
      );
    case 'face_sunglasses':
      return (
        <g>
          <line x1="121" y1="157" x2="136" y2="158" stroke={INK} strokeWidth="4" />
          <line x1="264" y1="158" x2="279" y2="157" stroke={INK} strokeWidth="4" />
          <rect x="136" y="145" width="50" height="34" rx="10" fill="#32293d" stroke={INK} strokeWidth="4" />
          <rect x="214" y="145" width="50" height="34" rx="10" fill="#32293d" stroke={INK} strokeWidth="4" />
          <path d="M 186,156 Q 200,152 214,156" fill="none" stroke={INK} strokeWidth="4" />
          <path d="M 145,151 L 157,170 M 224,151 L 236,170" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'face_cyber_visor':
      return (
        <g>
          <path
            d="M 128,146 Q 200,136 272,146 L 268,175 Q 236,179 200,170 Q 164,179 132,175 Z"
            fill={`url(#visor-${uid})`}
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M 142,153 L 174,150" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" opacity="0.82" />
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
          <path d="M 198,54 Q 201,36 195,26" fill="none" stroke="#37b24d" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 196,30 C 174,16 160,30 176,45 C 185,51 195,43 196,30 Z" fill="#8ce99a" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 196,30 C 216,12 234,24 220,41 C 211,49 199,43 196,30 Z" fill="#69db7c" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      );
    case 'hat_ribbon':
      return (
        <g>
          <path d="M 200,56 C 170,30 148,44 160,67 C 170,82 190,69 200,60 Z" fill="#ff758f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M 200,56 C 230,30 252,44 240,67 C 230,82 210,69 200,60 Z" fill="#ff758f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="200" cy="58" r="9.5" fill="#ff4d6d" stroke={INK} strokeWidth="4" />
        </g>
      );
    case 'hat_beanie':
      return (
        <g>
          <path d="M 114,122 C 114,66 150,46 200,46 C 250,46 286,66 286,122 Z" fill="#ffeaa7" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <circle cx="200" cy="40" r="13" fill="#fff5d1" stroke={INK} strokeWidth="4" />
          <path d="M 110,106 Q 200,94 290,106 L 288,128 Q 200,116 112,128 Z" fill="#ffd875" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 145,104 L 145,124 M 180,101 L 180,121 M 220,101 L 220,121 M 255,104 L 255,124" stroke={INK} strokeWidth="2.8" opacity="0.5" />
        </g>
      );
    case 'hat_cap_navy':
      return (
        <g>
          <path
            d="M 113,120 C 113,64 150,48 200,48 C 250,48 287,64 287,120 Q 200,104 113,120 Z"
            fill="#4c638c"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <ellipse cx="200" cy="46" rx="8" ry="4" fill="#394d70" stroke={INK} strokeWidth="3.6" />
          <path
            d="M 200,92 C 189,84 188,75 195,75 C 198,75 200,78 200,78 C 200,78 202,75 205,75 C 212,75 211,84 200,92 Z"
            fill="#ff9ebb"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M 106,119 Q 198,94 294,123 C 284,136 258,134 232,124 Q 174,109 106,124 Z"
            fill="#394d70"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'hat_beret':
      return (
        <g>
          <path
            d="M 106,116 C 98,76 146,48 212,54 C 268,58 298,84 286,118 Q 200,104 106,116 Z"
            fill="#ff9696"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path d="M 204,53 L 210,41" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M 114,116 Q 200,104 284,118" fill="none" stroke="#e06c6c" strokeWidth="4.5" />
        </g>
      );
    case 'hat_frog_hood':
      return (
        <g>
          {/* Seamless single-piece frog hood silhouette (eye bumps merged cleanly into hood!) */}
          <path
            d="M 122,76 C 116,52 146,38 164,56 Q 200,48 236,56 C 254,38 284,52 278,76 C 304,104 308,154 298,194 C 288,218 250,230 200,230 C 150,230 112,218 102,194 C 92,154 96,104 122,76 Z
               M 200,98 C 156,98 130,124 130,162 C 130,196 158,215 200,215 C 242,215 270,196 270,162 C 270,124 244,98 200,98 Z"
            fill="#98edb6"
            fillRule="evenodd"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          {/* Cute frog eyes inside the merged bumps */}
          <circle cx="145" cy="67" r="14.5" fill="#fffdf7" stroke={INK} strokeWidth="3.6" />
          <circle cx="145" cy="67" r="9.5" fill={INK} />
          <circle cx="141" cy="63" r="3.4" fill="#ffffff" />

          <circle cx="255" cy="67" r="14.5" fill="#fffdf7" stroke={INK} strokeWidth="3.6" />
          <circle cx="255" cy="67" r="9.5" fill={INK} />
          <circle cx="251" cy="63" r="3.4" fill="#ffffff" />

          {/* Cute tiny frog smile between eyes */}
          <path d="M 193,74 Q 200,79 207,74" fill="none" stroke="#47875e" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'hat_cat_headset':
      return (
        <g>
          {/* Plush padded headband arch */}
          <path
            d="M 100,152 C 98,74 142,46 200,46 C 258,46 302,74 300,152"
            fill="none"
            stroke={INK}
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d="M 100,152 C 98,74 142,46 200,46 C 258,46 302,74 300,152"
            fill="none"
            stroke="#fff3da"
            strokeWidth="11"
            strokeLinecap="round"
          />
          {/* Bold cute cat ears like proposal #2! */}
          <path d="M 114,88 L 120,38 L 166,60 Z" fill="#fff3da" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 125,82 L 130,50 L 157,64 Z" fill="#ffa8c2" />
          <path d="M 286,88 L 280,38 L 234,60 Z" fill="#fff3da" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 275,82 L 270,50 L 243,64 Z" fill="#ffa8c2" />

          {/* Plush oval earcups hugging ears */}
          <rect x="86" y="138" width="26" height="56" rx="13" fill="#ffb3c9" stroke={INK} strokeWidth="4.2" />
          <rect x="92" y="146" width="9" height="40" rx="4.5" fill="#fff3da" />
          <rect x="288" y="138" width="26" height="56" rx="13" fill="#ffb3c9" stroke={INK} strokeWidth="4.2" />
          <rect x="299" y="146" width="9" height="40" rx="4.5" fill="#fff3da" />
        </g>
      );
    case 'hat_wizard':
      return (
        <g>
          {/* Plush wide front brim arch + starry crooked cone matching proposal #3! */}
          <path
            d="M 78,132 C 88,92 312,92 322,132 C 292,110 108,110 78,132 Z"
            fill="#a488f5"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M 124,104 C 146,56 180,24 214,20 C 238,18 256,36 244,46 C 230,48 224,40 218,44 C 238,66 258,86 276,104 Q 200,90 124,104 Z"
            fill="#b89eff"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          {/* Cute pastel stars on cone */}
          <path d="M 184,60 L 188,69 L 198,70 L 190,77 L 192,86 L 184,81 L 176,86 L 178,77 L 170,70 L 180,69 Z" fill="#e5dbff" />
          <circle cx="216" cy="78" r="4.5" fill="#e5dbff" />
          <circle cx="204" cy="44" r="3.5" fill="#f3f0ff" />
        </g>
      );
    case 'hat_space_helmet':
      return (
        <g>
          <path
            d="M 200,48 C 272,48 308,92 308,158 C 308,208 268,232 200,232 C 132,232 92,208 92,158 C 92,92 128,48 200,48 Z
               M 200,90 C 150,90 124,120 124,160 C 124,196 154,214 200,214 C 246,214 276,196 276,160 C 276,120 250,90 200,90 Z"
            fill="#eff6ff"
            fillRule="evenodd"
            stroke={INK}
            strokeWidth="4.2"
          />
          <rect x="82" y="136" width="14" height="44" rx="7" fill="#74c0fc" stroke={INK} strokeWidth="4" />
          <rect x="304" y="136" width="14" height="44" rx="7" fill="#74c0fc" stroke={INK} strokeWidth="4" />
          <path d="M 138,110 Q 160,96 188,98" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.88" />
        </g>
      );
    case 'hat_crown':
      return (
        <g transform="rotate(14 236 52)">
          <path
            d="M 206,66 L 202,32 L 222,48 L 236,26 L 250,48 L 270,32 L 266,66 Q 236,72 206,66 Z"
            fill="#ffd43b"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M 236,45 L 241,53 L 236,61 L 231,53 Z" fill="#ff8fab" stroke={INK} strokeWidth="2.2" />
        </g>
      );
    default:
      return null;
  }
}

/* ==================== PLUSH CEL-SHADED TOPS (13종) ==================== */

function TopLayer({ topId }: { topId: string }) {
  // Longer, slightly A-line chibi torso (Y = 228..324, height 96px!)
  const baseTorso =
    'M 150,228 Q 200,240 250,228 C 258,258 262,294 258,322 Q 200,332 142,322 C 138,294 142,258 150,228 Z';

  switch (topId) {
    case 'top_striped':
      return (
        <g>
          <path d={baseTorso} fill="#ffffff" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 146,252 L 254,252 M 143,274 L 257,274 M 141,296 L 259,296 M 142,316 L 258,316" stroke="#4dabf7" strokeWidth="5.5" />
          <path d={baseTorso} fill="none" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 176,230 Q 200,244 224,230" fill="none" stroke="#339af0" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'top_hoodie_gray':
    case 'top_hoodie_pink': {
      const main = topId === 'top_hoodie_pink' ? '#ffc8d8' : '#cbcdd4';
      const shade = topId === 'top_hoodie_pink' ? '#f0a8be' : '#b2b6c0';
      return (
        <g>
          <path d={baseTorso} fill={main} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Ribbed bottom waistband */}
          <path d="M 143,313 Q 200,322 257,313 L 258,322 Q 200,332 142,322 Z" fill={shade} stroke={INK} strokeWidth="3.6" />
          {/* Plush hoodie collar */}
          <path
            d="M 156,227 Q 200,252 244,227 C 248,241 226,251 200,251 C 174,251 152,241 156,227 Z"
            fill={shade}
            stroke={INK}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          {/* Rounded kangaroo pocket + drawstrings */}
          <path
            d="M 168,286 Q 200,284 232,286 L 238,314 Q 200,320 162,314 Z"
            fill={shade}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path d="M 189,246 L 188,278 M 211,246 L 212,278" stroke="#f8f9fa" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M 189,246 L 188,278 M 211,246 L 212,278" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
        </g>
      );
    }
    case 'top_sweat_navy':
      return (
        <g>
          <path d={baseTorso} fill="#3f61de" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 185,234 L 200,250 L 215,234" fill="none" stroke="#748ffc" strokeWidth="3.6" strokeLinejoin="round" />
          <rect x="180" y="264" width="40" height="24" rx="6" fill="#edf2ff" stroke={INK} strokeWidth="3" />
          <path d="M 193,272 L 187,276 L 193,280 M 207,272 L 213,276 L 207,280" fill="none" stroke="#3f61de" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'top_cardigan':
      return (
        <g>
          <path d={baseTorso} fill="#fff3c4" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 178,230 L 200,270 L 222,230 Z" fill="#ffffff" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <line x1="200" y1="270" x2="200" y2="326" stroke={INK} strokeWidth="3.6" />
          <circle cx="200" cy="282" r="3.6" fill="#a66d3b" />
          <circle cx="200" cy="298" r="3.6" fill="#a66d3b" />
          <circle cx="200" cy="314" r="3.6" fill="#a66d3b" />
        </g>
      );
    case 'top_campus_vest':
      return (
        <g>
          <path d={baseTorso} fill="#ebd7b9" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Crisp white shirt V-collar + cute red bow */}
          <path d="M 176,229 L 200,264 L 224,229 Z" fill="#ffffff" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M 186,230 L 200,246 L 214,230" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 200,247 L 188,241 L 190,256 Z M 200,247 L 212,241 L 210,256 Z" fill="#e03131" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M 143,314 Q 200,323 257,314" fill="none" stroke="#cfb38a" strokeWidth="5" />
        </g>
      );
    case 'top_check_shirt':
      return (
        <g>
          <path d={baseTorso} fill="#ff9975" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 164,232 L 164,322 M 236,232 L 236,322 M 145,266 L 255,266 M 143,296 L 257,296" stroke="#d95b38" strokeWidth="3.5" opacity="0.5" />
          <path d="M 183,231 L 217,231 L 219,326 L 181,326 Z" fill="#ffffff" stroke={INK} strokeWidth="3.6" />
        </g>
      );
    case 'top_varsity':
      return (
        <g>
          <path d={baseTorso} fill="#1598ad" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <line x1="200" y1="236" x2="200" y2="326" stroke="#ffffff" strokeWidth="4.2" />
          <circle cx="192" cy="258" r="2.8" fill="#ffffff" />
          <circle cx="192" cy="280" r="2.8" fill="#ffffff" />
          <circle cx="192" cy="302" r="2.8" fill="#ffffff" />
          <rect x="214" y="256" width="20" height="24" rx="4" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
          <text x="224" y="273" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1598ad" fontFamily="sans-serif">P</text>
        </g>
      );
    case 'top_frog_coat':
      return (
        <g>
          <path
            d="M 150,228 Q 200,240 250,228 L 266,330 Q 200,340 134,330 Z"
            fill="#98edb6"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <line x1="200" y1="236" x2="200" y2="334" stroke={INK} strokeWidth="3.4" />
          <circle cx="191" cy="264" r="3.6" fill="#40c057" stroke={INK} strokeWidth="2.2" />
          <circle cx="191" cy="292" r="3.6" fill="#40c057" stroke={INK} strokeWidth="2.2" />
          <path d="M 152,298 L 174,305 M 248,298 L 226,305" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        </g>
      );
    case 'top_wizard_robe':
      return (
        <g>
          <path
            d="M 150,228 Q 200,240 250,228 L 268,338 Q 200,348 132,338 Z"
            fill="#b89eff"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path d="M 186,234 L 174,340 L 226,340 L 214,234 Z" fill="#9b7ef0" stroke={INK} strokeWidth="3.4" />
          <circle cx="200" cy="246" r="8.5" fill="#ffd43b" stroke={INK} strokeWidth="3" />
          <circle cx="158" cy="292" r="4.5" fill="#ffe066" />
          <circle cx="242" cy="304" r="4.8" fill="#ffe066" />
        </g>
      );
    case 'top_space_suit':
      return (
        <g>
          <path d={baseTorso} fill="#f5f9ff" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Blue padded collar ring like proposal #4! */}
          <path
            d="M 154,226 Q 200,246 246,226 C 248,238 226,248 200,248 C 174,248 152,238 154,226 Z"
            fill="#8ec5fc"
            stroke={INK}
            strokeWidth="3.8"
          />
          <line x1="200" y1="248" x2="200" y2="326" stroke="#8ec5fc" strokeWidth="4.5" />
          <rect x="176" y="262" width="48" height="32" rx="8" fill="#d8ecff" stroke={INK} strokeWidth="3.2" />
          <circle cx="200" cy="278" r="8" fill="#ffd43b" stroke={INK} strokeWidth="2.6" />
          <path d="M 143,314 Q 200,322 257,314" fill="none" stroke="#8ec5fc" strokeWidth="5.5" />
        </g>
      );
    case 'top_cyber_jacket':
      return (
        <g>
          <path d={baseTorso} fill="#2c3347" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          {/* High tech collar + neon mint zipper & chest stripes like proposal #2! */}
          <path d="M 174,224 L 200,238 L 226,224 L 224,240 L 176,240 Z" fill="#2c3347" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <line x1="200" y1="234" x2="200" y2="325" stroke="#72efd2" strokeWidth="5.5" />
          <path d="M 156,258 L 184,268 M 244,258 L 216,268" stroke="#72efd2" strokeWidth="4" strokeLinecap="round" />
          <path d="M 143,315 Q 200,323 257,315" fill="none" stroke="#72efd2" strokeWidth="5" />
        </g>
      );
    default:
      return (
        <g>
          <path d={baseTorso} fill="#ffffff" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 143,314 Q 200,322 257,314 L 258,322 Q 200,332 142,322 Z" fill="#e9eef4" />
          <path d={baseTorso} fill="none" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
        </g>
      );
  }
}

/* ==================== BOTTOMS (9종) & 3D SHOES (6종) ==================== */

function BottomLayer({ bottomId }: { bottomId: string }) {
  const fullPants = (fill: string, shade: string, stripe?: string, cuff?: string) => (
    <g>
      <path
        d="M 146,318 L 254,318 L 246,390 L 210,390 L 204,348 L 196,348 L 190,390 L 154,390 Z"
        fill={fill}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M 190,348 L 210,348 L 206,362 L 194,362 Z" fill={shade} opacity="0.5" />
      {stripe && <path d="M 154,324 L 157,388 M 246,324 L 243,388" stroke={stripe} strokeWidth="4" />}
      {cuff && <path d="M 154,385 L 190,385 M 210,385 L 246,385" stroke={cuff} strokeWidth="5.5" strokeLinecap="round" />}
    </g>
  );

  switch (bottomId) {
    case 'bot_denim_jeans':
      return fullPants('#648de0', '#4d73c2', '#99baff');
    case 'bot_jogger_black':
      return fullPants('#3d404d', '#282a34', undefined, '#262832');
    case 'bot_beige_chinos':
      return fullPants('#edd5b3', '#d4b892');
    case 'bot_cargo_khaki':
      return (
        <g>
          {fullPants('#91a87d', '#768c63')}
          <rect x="146" y="346" width="15" height="20" rx="3" fill="#7a9166" stroke={INK} strokeWidth="3" />
          <rect x="239" y="346" width="15" height="20" rx="3" fill="#7a9166" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'bot_space_pants':
      return fullPants('#f2f8ff', '#d5e6fa', undefined, '#8ec5fc');
    case 'bot_cyber_pants':
      return fullPants('#272d40', '#191c28', '#72efd2', '#72efd2');
    case 'bot_overalls':
      return fullPants('#6b99ee', '#527fd4');
    case 'bot_plaid_skirt':
      return (
        <g>
          <path
            d="M 146,317 L 254,317 L 266,358 Q 200,366 134,358 Z"
            fill="#a17f68"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path d="M 168,320 L 161,359 M 200,320 L 200,362 M 232,320 L 239,359" stroke={INK} strokeWidth="3" />
          <path d="M 140,341 L 260,341" stroke="#dec0a6" strokeWidth="3.5" opacity="0.72" />
        </g>
      );
    default:
      return (
        <path
          d="M 146,318 L 254,318 L 248,356 L 208,356 L 200,342 L 192,356 L 152,356 Z"
          fill="#8ecae6"
          stroke={INK}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      );
  }
}

function OverallsBib() {
  return (
    <g>
      <rect x="165" y="232" width="11" height="52" rx="3" fill="#6b99ee" stroke={INK} strokeWidth="3.4" />
      <rect x="224" y="232" width="11" height="52" rx="3" fill="#6b99ee" stroke={INK} strokeWidth="3.4" />
      <path d="M 163,278 L 237,278 L 250,322 L 150,322 Z" fill="#6b99ee" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="171" cy="285" r="3.2" fill="#ffd43b" />
      <circle cx="229" cy="285" r="3.2" fill="#ffd43b" />
      <rect x="183" y="292" width="34" height="20" rx="4" fill="#527fd4" stroke={INK} strokeWidth="2.8" />
    </g>
  );
}

function ShoesLayer({ shoesId }: { shoesId: string }) {
  const detailedSneaker = (upper: string, sole = '#ffffff') => (
    <g>
      <rect x="160" y="378" width="26" height="16" fill="#ffffff" stroke={INK} strokeWidth="3.6" />
      <rect x="214" y="378" width="26" height="16" fill="#ffffff" stroke={INK} strokeWidth="3.6" />

      <path d="M 142,414 C 142,392 160,386 190,389 L 192,414 C 174,420 152,420 142,414 Z" fill={upper} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <path d="M 143,412 C 145,400 162,400 169,414 Z" fill="#ffffff" opacity="0.9" />
      <path d="M 166,392 L 177,395" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      <path d="M 142,412 Q 167,419 192,413" fill="none" stroke={sole} strokeWidth="4.2" strokeLinecap="round" />

      <path d="M 258,414 C 258,392 240,386 210,389 L 208,414 C 226,420 248,420 258,414 Z" fill={upper} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <path d="M 257,412 C 255,400 238,400 231,414 Z" fill="#ffffff" opacity="0.9" />
      <path d="M 234,392 L 223,395" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      <path d="M 258,412 Q 233,419 208,413" fill="none" stroke={sole} strokeWidth="4.2" strokeLinecap="round" />
    </g>
  );

  switch (shoesId) {
    case 'shoe_converse_red':
      return detailedSneaker('#ff6b6b');
    case 'shoe_sneakers_pink':
      return detailedSneaker('#c8a2eb');
    case 'shoe_loafers_brown':
      return (
        <g>
          <rect x="160" y="378" width="26" height="16" fill="#ffffff" stroke={INK} strokeWidth="3.6" />
          <rect x="214" y="378" width="26" height="16" fill="#ffffff" stroke={INK} strokeWidth="3.6" />
          <path d="M 144,414 C 144,394 160,388 190,390 L 191,414 C 174,420 152,420 144,414 Z" fill="#7f4f24" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 256,414 C 256,394 240,388 210,390 L 209,414 C 226,420 248,420 256,414 Z" fill="#7f4f24" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
        </g>
      );
    case 'shoe_cyber_kicks':
      return detailedSneaker('#2c3347', '#72efd2');
    case 'shoe_rainboots_yellow':
      return (
        <g>
          <path d="M 156,374 L 190,374 L 192,415 C 174,420 150,420 142,413 C 142,398 154,396 156,388 Z" fill="#ffd84d" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <path d="M 244,374 L 210,374 L 208,415 C 226,420 250,420 258,413 C 258,398 246,396 244,388 Z" fill="#ffd84d" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
        </g>
      );
    default:
      return detailedSneaker('#82c4f8');
  }
}

/* ==================== BOLD STATEMENT PROPS & HAND-GRIP SANDWICH ==================== */

function HandGripSandwich({ handId, sleeve }: { handId: string; sleeve: SleeveSpec }) {
  const raisedWand = handId === 'hand_wand';

  if (raisedWand) {
    // Joyful raised-arm wand pose just like proposal #3!
    return (
      <g>
        <path
          d="M 246,238 C 268,228 286,210 296,194 C 304,202 296,228 274,254 L 252,268 Z"
          fill={sleeve.short ? SKIN : sleeve.fill}
          stroke={INK}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        {/* Star wand shaft + bold pastel star */}
        <rect x="292" y="148" width="9" height="96" rx="4.5" transform="rotate(6 296 196)" fill="#ffa8c2" stroke={INK} strokeWidth="3.6" />
        <path
          d="M 300,118 L 308,136 L 328,139 L 313,152 L 317,171 L 300,161 L 283,171 L 287,152 L 272,139 L 292,136 Z"
          fill="#ffb8d9"
          stroke={INK}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        {/* Curled hand gripping wand */}
        <ellipse cx="295" cy="196" rx="13" ry="11" fill={SKIN} stroke={INK} strokeWidth="3.8" />
        <path d="M 288,192 L 301,192 M 288,199 L 301,199" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g>
      {/* Plush bent right arm coming forward */}
      <path
        d="M 248,236 C 274,250 288,274 278,294 C 270,304 250,298 242,284"
        fill={sleeve.short ? SKIN : sleeve.fill}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {sleeve.short && (
        <path
          d="M 248,234 C 264,244 274,256 276,268 L 252,274 Z"
          fill={sleeve.fill}
          stroke={INK}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}

      <HeldPropGraphic handId={handId} />

      {/* Curled gripping fingers wrapping over the prop */}
      <g fill={SKIN} stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
        <ellipse cx="260" cy="276" rx="10.5" ry="5" />
        <ellipse cx="261" cy="284" rx="10" ry="4.8" />
        <ellipse cx="259" cy="292" rx="9" ry="4.5" />
      </g>
    </g>
  );
}

function HeldPropGraphic({ handId }: { handId: string }) {
  switch (handId) {
    case 'hand_coffee':
      return (
        <g transform="rotate(-3 256 276)">
          <line x1="258" y1="220" x2="254" y2="256" stroke="#94a3b8" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M 234,252 L 276,252 L 270,308 L 240,308 Z" fill="#eef6ff" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M 237,264 L 273,264 L 268,305 L 242,305 Z" fill="#9c6644" />
          <rect x="244" y="268" width="9" height="9" rx="2" fill="#ffffff" opacity="0.72" />
          <rect x="256" y="274" width="9" height="9" rx="2" fill="#ffffff" opacity="0.72" />
          <path d="M 232,252 C 232,233 278,233 278,252 Z" fill="#ffffff" opacity="0.9" stroke={INK} strokeWidth="3.8" />
        </g>
      );
    case 'hand_bungeoppang':
      return (
        <g transform="rotate(6 260 280)">
          <ellipse cx="260" cy="252" rx="20" ry="15" fill="#f59f00" stroke={INK} strokeWidth="3.8" />
          <circle cx="253" cy="248" r="2.4" fill={INK} />
          <path d="M 238,260 L 282,260 L 276,306 L 244,306 Z" fill="#f3d9b1" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      );
    case 'hand_laptop':
      return (
        <g transform="rotate(-6 264 274)">
          {/* Large statement pastel laptop like proposal #1! */}
          <rect x="234" y="218" width="76" height="52" rx="6" fill="#d0bfff" stroke={INK} strokeWidth="4" />
          <rect x="240" y="224" width="64" height="40" rx="3.5" fill="#f8f0fc" />
          <circle cx="272" cy="244" r="5.5" fill="#ffffff" />
          <path d="M 216,270 L 304,270 L 316,282 L 228,282 Z" fill="#b197fc" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      );
    case 'hand_keyboard':
      return (
        <g transform="rotate(-16 268 278)">
          <rect x="226" y="260" width="80" height="32" rx="6" fill="#e7f5ff" stroke={INK} strokeWidth="3.8" />
          <rect x="233" y="267" width="12" height="8" rx="1.5" fill="#ff8fab" />
          <rect x="248" y="267" width="12" height="8" rx="1.5" fill="#ffd43b" />
          <rect x="263" y="267" width="12" height="8" rx="1.5" fill="#63e6be" />
          <rect x="278" y="267" width="20" height="8" rx="1.5" fill="#74c0fc" />
          <rect x="238" y="279" width="56" height="7" rx="1.5" fill="#ffffff" />
        </g>
      );
    case 'hand_sword':
      return (
        <g transform="rotate(122 262 286)">
          {/* Large glowing emerald crystal sword held forward/downward like proposal #2! */}
          <path
            d="M 262,158 L 278,186 L 274,268 L 250,268 L 246,186 Z"
            fill="#63e6be"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <line x1="262" y1="166" x2="262" y2="266" stroke="#d3f9d8" strokeWidth="4.5" />
          <path d="M 236,268 L 288,268 L 280,279 L 244,279 Z" fill="#38d9a9" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="257" y="279" width="10" height="32" rx="3.5" fill="#495057" stroke={INK} strokeWidth="3.6" />
        </g>
      );
    default:
      return null;
  }
}
