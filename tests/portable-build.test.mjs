import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, readFileSync, renameSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prepareBuild } from '../scripts/prepare-build.mjs';

test('external aliases still resolve after physically moving the build to a shallower directory', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'portable-build-'));
  try {
    const modules = path.join(root, 'node_modules');
    const dependency = path.join(modules, 'sharp');
    const build = path.join(root, '.deploy', 'stage', '.next');
    mkdirSync(dependency, { recursive: true });
    mkdirSync(path.join(build, 'node_modules'), { recursive: true });
    writeFileSync(path.join(dependency, 'package.json'), '{"name":"sharp","version":"1.0.0"}');
    const alias = path.join(build, 'node_modules', 'sharp-generated-alias');
    symlinkSync(process.platform === 'win32' ? dependency : '../../../../node_modules/sharp', alias, process.platform === 'win32' ? 'junction' : 'dir');
    assert.equal(realpathSync(alias), realpathSync(dependency));
    assert.equal(prepareBuild(build, modules), 1);
    const moved = path.join(root, '.next');
    renameSync(build, moved);
    assert.equal(readFileSync(path.join(moved, 'node_modules', 'sharp-generated-alias', 'package.json'), 'utf8'), '{"name":"sharp","version":"1.0.0"}');
    assert.equal(prepareBuild(moved, modules), 1);
  } finally { assert.ok(path.resolve(root).startsWith(path.resolve(tmpdir()) + path.sep)); rmSync(root, { recursive: true, force: true }); }
});

test('does not rewrite aliases outside the installation dependency directory', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'portable-build-'));
  try {
    const build = path.join(root, 'build');
    const modules = path.join(root, 'node_modules');
    const outside = path.join(root, 'other-installation');
    for (const directory of [path.join(build, 'node_modules'), modules, outside]) mkdirSync(directory, { recursive: true });
    symlinkSync(outside, path.join(build, 'node_modules', 'foreign'), 'junction');
    assert.throws(() => prepareBuild(build, modules), /escapes installation/);
  } finally { assert.ok(path.resolve(root).startsWith(path.resolve(tmpdir()) + path.sep)); rmSync(root, { recursive: true, force: true }); }
});
