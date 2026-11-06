/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { de } from '../../i18n/de';
import { en } from '../../i18n/en';
import { es } from '../../i18n/es';

// The types already force every key to exist; this also catches empty texts
// and functions that throw or return nothing for ordinary inputs.
function walk(a: unknown, b: unknown, path: string, problems: string[]) {
  if (typeof a === 'function') {
    if (typeof b !== 'function') return void problems.push(`${path}: not a function`);
    // Sample inputs: a list of names for the one function that takes a list, otherwise
    // 1 and 2 for every argument (works for names and counts alike, and covers singular and plural).
    for (const n of [1, 2]) {
      const args = path.endsWith('notPlacedBody') ? [n === 1 ? ['Mia'] : ['Mia', 'Leo']] : Array((a as () => void).length).fill(n);
      const out = (b as (...x: unknown[]) => unknown)(...args);
      if (typeof out !== 'string' || !out.trim()) problems.push(`${path}: empty result`);
    }
    return;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || b.length !== a.length) problems.push(`${path}: list length differs`);
    return;
  }
  if (typeof a === 'object' && a) {
    for (const key of Object.keys(a)) walk((a as never)[key], (b as never)?.[key], `${path}.${key}`, problems);
    return;
  }
  if (typeof b !== 'string' || !b.trim()) problems.push(`${path}: missing text`);
}

describe('translations', () => {
  for (const [name, dict] of Object.entries({ de, es })) {
    it(`${name} has every text, none empty`, () => {
      const problems: string[] = [];
      walk(en, dict, name, problems);
      assert.deepEqual(problems, []);
    });
  }
  it('use the right plural forms', () => {
    assert.equal(en.common.sips(1), '1 sip');
    assert.equal(de.common.sips(3), '3 Schlucke');
    assert.equal(es.common.sips(1), '1 trago');
    assert.equal(es.dialogs.notPlacedBody(['Mia', 'Inés']).startsWith('Mia e Inés siguen'), true);
  });
});
