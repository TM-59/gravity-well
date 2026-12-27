// Compares the numbers and button names on the how-to-play page (web/help_text.js) with the game's sources.
// Run: node scripts/help-check.cjs
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const root = join(__dirname, '..');
/** @param {string} file */
const read = (file) => readFileSync(join(root, file), 'utf8');
/** @param {string} name */
const constant = (name) => {
  const found = read('src/voyage.c').match(new RegExp(`#define ${name}[\\s\\\\]+([0-9.]+)`));
  assert(found, `src/voyage.c has no ${name}`);
  return String(Number(found[1]));
};

(async () => {
  const { text, icons } = await import(pathToFileURL(join(root, 'web/help_text.js')).href);
  const dictionary = read('web/i18n.js');
  for (const lang of ['ja', 'en']) {
    const page = JSON.stringify(text[lang]);
    for (const name of ['RED_LINE', 'LEG_LIMIT'])
      assert(
        page.includes(constant(name)),
        `${lang}: ${name} is ${constant(name)}, not on the page`,
      );
    assert.equal(text[lang].loop.length, icons.length, `${lang}: one picture per step`);
  }
  assert.match(read('src/voyage.h'), /V_LEGS = 5/, 'the page says five legs');
  // Every button the page names must exist under that name in the dictionary.
  for (const name of ['上げる', '下げる', '合わせる', '氷の航行を始める', '自分で操縦する', '救援'])
    assert(dictionary.includes(`'${name}'`), `no button or label is called ${name}`);
  for (const name of ['RAISE', 'LOWER', 'MATCH', 'Start the ice run', 'Take control', 'Tows'])
    assert(dictionary.includes(`'${name}'`), `no button or label is called ${name}`);
  console.log('PASS help page matches the game');
})();
