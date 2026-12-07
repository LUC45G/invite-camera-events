import { readdirSync, realpathSync, unlinkSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Turbopack's relative external aliases break when .next moves out of staging.
export function prepareBuild(buildDirectory, modulesDirectory) {
  const modules = realpathSync(modulesDirectory);
  const aliases = path.join(buildDirectory, 'node_modules');
  let prepared = 0;
  function visit(directory) {
    let entries;
    try { entries = readdirSync(directory, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT' && directory === aliases) return; throw error; }
    for (const entry of entries) {
      const filename = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        const target = realpathSync(filename);
        if (target !== modules && !target.startsWith(modules + path.sep)) throw new Error('External alias escapes installation node_modules: ' + filename);
        unlinkSync(filename);
        symlinkSync(target, filename, 'junction');
        prepared++;
      } else if (entry.isDirectory()) visit(filename);
    }
  }
  visit(aliases);
  return prepared;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.length !== 4) throw new Error('Usage: node scripts/prepare-build.mjs <build-directory> <installation-node_modules>');
  console.log('Prepared external dependency aliases:', prepareBuild(process.argv[2], process.argv[3]));
}
