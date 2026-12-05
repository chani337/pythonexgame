import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { WARDROBE_ITEMS } from '../src/utils/petWardrobe';

describe('migrations/008 — 서버의 코디 아이템 가격표', () => {
  it('petWardrobe.ts 의 아이템·가격과 똑같다', () => {
    const sql = fs.readFileSync('migrations/008_wardrobe_check.sql', 'utf8');
    const rows = [...sql.matchAll(/\('([a-z0-9_]+)', '([a-z]+)', (\d+)\)/g)].map((m) => `${m[1]}|${m[2]}|${m[3]}`);
    const items = WARDROBE_ITEMS.map((i) => `${i.id}|${i.slot}|${i.price}`);
    expect(rows.sort()).toEqual(items.sort());
  });
});
