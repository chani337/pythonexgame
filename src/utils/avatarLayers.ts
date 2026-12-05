// Which sprite layers make up an outfit, bottom to top. Shared by the on-screen
// rig (AvatarRig.ChibiPaperDoll) and the PNG card export, so the two can't
// drift apart when a layering rule changes.
import { ITEM_BY_ID } from './petWardrobe';
import type { EquippedWardrobe, HatFitMode } from './petWardrobe';

export function avatarLayerPaths(equipped: EquippedWardrobe): string[] {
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
