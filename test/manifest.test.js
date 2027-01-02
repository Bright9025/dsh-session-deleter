import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('package name, patch row, and Client module id agree', () => {
  assert.equal(pkg.name, '@bright9025/dsh-session-deleter');
  assert.match(read('cordis.patch.yml'), new RegExp(`name: '${pkg.name.replace('/', '\\/')}'`));
  assert.match(read('src/client.js'), /id: '@bright9025\/dsh-session-deleter'/);
  for (const file of ['src/index.js', 'src/client.js', 'cordis.patch.yml', 'package.json', 'locale/en.json', 'locale/zh.json']) {
    assert.equal(read(file).includes('@local/'), false, `${file} must not keep the old local scope`);
  }
  const client = read('src/client.js');
  assert.match(client, /contextMenus\.register/);
  assert.match(client, /afterContent: true/);
  assert.match(client, /danger: true/);
  assert.equal(client.includes('sidebar.workspaces.session.menu.item'), false);
  assert.deepEqual(pkg.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-workspace',
    '@deepseek-ai/dsh-client-ui-context-menu',
  ]);
});

test('publish manifest is complete and points at the public repository', () => {
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.author, 'Bright9025');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.private, undefined);
  assert.deepEqual(pkg.publishConfig, { access: 'public' });
  assert.equal(pkg.repository.url, 'git+https://github.com/Bright9025/dsh-session-deleter.git');
  assert.equal(pkg.homepage, 'https://github.com/Bright9025/dsh-session-deleter#readme');
  assert.equal(pkg.bugs.url, 'https://github.com/Bright9025/dsh-session-deleter/issues');
  assert.equal(pkg.engines.node, '>=20');
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.2 || ^0.4.0-rc.1');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.scripts.test, 'node --test');
  assert.match(read('LICENSE'), /MIT License/);
  assert.match(read('LICENSE'), /Copyright \(c\) 2026 Bright9025/);
});

test('files whitelist contains only runtime files and every listed path exists', () => {
  assert.deepEqual(pkg.files, [
    'src/*.js',
    'cordis.patch.yml',
    'locale/*.json',
    'icon.svg',
    'README.md',
    'LICENSE',
  ]);
  for (const entry of pkg.files) {
    if (entry.includes('*')) {
      const dir = path.dirname(entry);
      const ext = path.extname(entry);
      const files = fs.readdirSync(path.join(root, dir)).filter((name) => name.endsWith(ext));
      assert.ok(files.length > 0, `${entry} matches at least one file`);
    } else {
      assert.equal(fs.existsSync(path.join(root, entry)), true, `${entry} exists`);
    }
  }
  for (const entry of pkg.files) {
    assert.equal(/^(test|docs|CONTRIBUTING|\.github)/.test(entry), false, `${entry} is not a publish artifact`);
  }
  assert.equal(pkg.exports['.'], './src/index.js');
  assert.equal(pkg.exports['./client'], './src/client.js');
  assert.equal(fs.existsSync(path.join(root, 'src/index.js')), true);
  assert.equal(fs.existsSync(path.join(root, 'src/client.js')), true);
});

test('both READMEs carry the package version and matching section outline', () => {
  const zh = read('README.md');
  const en = read('README.en.md');
  for (const text of [zh, en]) {
    assert.ok(text.includes(`**v${pkg.version}**`), 'current version line present');
    assert.ok(text.includes(`@bright9025/dsh-session-deleter`), 'package name present');
    assert.ok(text.includes('https://github.com/Bright9025/dsh-session-deleter/blob/main/README.en.md'), 'absolute language link');
    assert.ok(text.includes('https://www.npmjs.com/package/@bright9025/dsh-session-deleter'), 'npm page link');
    assert.ok(text.includes('https://github.com/Bright9025/dsh-session-deleter/blob/main/LICENSE'), 'absolute license link');
    assert.ok(text.includes('https://github.com/Bright9025/dsh-session-deleter/blob/main/CONTRIBUTING.md'), 'absolute contributing link');
    assert.ok(text.includes('0.4.0-rc.2'), 'README records the verified DSH 0.4.0-rc.2 release');
    assert.ok(text.includes('0.4.1-alpha.2'), 'README warns that DSH 0.4.1-alpha.2+ includes the official feature');
  }
  assert.ok(zh.includes('启用本插件不会出现菜单重复'), 'Chinese README records the tested no-duplicate behavior');
  assert.ok(en.includes('Enabling this plugin on that version does not produce duplicate menu entries'), 'English README records the tested no-duplicate behavior');
  const headings = (text) => [...text.matchAll(/^## (\S+)/gm)].map((match) => match[1]);
  assert.deepEqual(headings(zh), headings(en));
  assert.equal(headings(zh).length, 11);
});
