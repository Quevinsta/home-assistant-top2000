const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../custom_components/top2000/sidebar-icons.js'), 'utf8');

test('local icon registers through both HA icon APIs without disturbing existing sets', async () => {
  const existing = { getIcon: async () => ({ path: 'other' }) };
  const legacy = async () => ({ path: 'legacy' });
  const window = { customIcons: { other: existing }, customIconsets: { other: legacy } };
  vm.runInNewContext(source, { window });
  assert.equal(window.customIcons.other, existing);
  assert.equal(window.customIconsets.other, legacy);
  const modern = await window.customIcons.top2000.getIcon('control-center');
  const old = await window.customIconsets.top2000('control-center');
  assert.equal(modern.path, old.path);
  assert.match(modern.path, /^M[\d. HVMZ]+.*Z$/);
  assert.equal(modern.viewBox, '0 0 24 24');
  assert.equal((await window.customIcons.top2000.getIconList())[0].name, 'control-center');
  assert.equal((await window.customIcons.top2000.getIcon('unknown')).path, '');
});

test('registers on a clean browser and is safe if loaded twice', async () => {
  const window = {};
  vm.runInNewContext(source, { window });
  const original = await window.customIcons.top2000.getIcon('control-center');
  vm.runInNewContext(source, { window });
  assert.equal((await window.customIconsets.top2000('control-center')).path, original.path);
});


test('app and CC use distinct local icon paths with the same brand geometry', async () => {
  const window = {};
  vm.runInNewContext(source, { window });
  const { getIcon, getIconList } = window.customIcons.top2000;
  const app = await getIcon('app');
  const cc = await getIcon('control-center');
  assert.notEqual(app.path, cc.path);
  assert.equal(app.path.split(' M').slice(0, 7).join(' M'), cc.path.split(' M').slice(0, 7).join(' M'));
  assert.equal((await window.customIconsets.top2000('app')).path, app.path);
  assert.equal(app.viewBox, '0 0 24 24');
  assert.equal(cc.viewBox, '0 0 24 24');
  assert.equal(Array.from(await getIconList(), i => i.name).join(','), 'control-center,app');
  for (const name of ['unknown', '__proto__', 'constructor', 'toString']) {
    assert.equal((await getIcon(name)).path, '');
  }
});
