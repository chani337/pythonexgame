// Which sprite layers make up an outfit, bottom to top. Shared by the on-screen
// rig (AvatarRig.ChibiPaperDoll) and the PNG card export, so the two can't
// drift apart when a layering rule changes.
import { ITEM_BY_ID } from './petWardrobe';
import type { EquippedWardrobe, HatFitMode } from './petWardrobe';

const BOOT_IDS = new Set([
  'shoe_rainboots_yellow',
  'shoe_cyber_kicks',
  'shoe_chelsea_black',
  'shoe_ugg_chestnut',
]);

const WIDE_PANTS_IDS = new Set([
  'bot_denim_jeans',
  'bot_cargo_khaki',
  'bot_wide_light_denim',
  'bot_black_denim',
  'bot_slacks_black',
  'bot_carpenter_white',
  'bot_long_skirt_ivory',
]);

export function avatarLayerPaths(equipped: EquippedWardrobe): string[] {
  const hatItem = ITEM_BY_ID.get(equipped.hat);
  const fitMode: HatFitMode = hatItem?.hatFitMode ?? 'none';
  const isMale = equipped.base === 'base_male';
  const isMuffler = equipped.face.startsWith('face_muffler_');
  const layers: string[] = [];

  if (fitMode !== 'full_hood') {
    layers.push(`hair_back/${equipped.hair}.webp`);
  }
  layers.push(isMale ? 'base/mannequin_male.webp' : 'base/mannequin_female.webp');

  if (equipped.expr !== 'expr_smile') {
    layers.push(`expr/${equipped.expr}.webp`);
  }
  if (equipped.face !== 'face_none' && !isMuffler) {
    layers.push(`face/${equipped.face}.webp`);
  }

  const isBoot = BOOT_IDS.has(equipped.shoes);
  const wideCuffPants = WIDE_PANTS_IDS.has(equipped.bottom);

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

  // Winter mufflers / scarves drape warmly over coat & sweater collars
  if (isMuffler) {
    layers.push(`face/${equipped.face}.webp`);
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
