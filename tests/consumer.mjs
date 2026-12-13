// Import the packed artifact from a separate project, so self-reference and
// files left in this checkout cannot hide an empty tarball or broken exports.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporary = join(root, '.tmp');
await mkdir(temporary, { recursive: true, mode: 0o700 });
const work = await mkdtemp(join(temporary, 'packed-consumer-'));
try {
  const [dry] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root }));
  console.log(`npm pack --dry-run: ${dry.id}`);
  for (const file of dry.files) console.log(`  ${file.path} (${file.size} bytes)`);
  assert.equal(dry.name, '@addiscorp/cqx-engine');
  const [packed] = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', work], { cwd: root }));
  const consumer = join(work, 'consumer');
  await mkdir(consumer);
  await writeFile(join(consumer, 'package.json'), '{"private":true,"type":"module"}\n');
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', join(work, packed.filename)],
    { cwd: consumer, stdio: 'inherit' });
  await writeFile(join(consumer, 'check.mjs'), `
    import assert from 'node:assert/strict';
    import { access, readFile } from 'node:fs/promises';
    import { policy, band, parsePath, toPath } from '@addiscorp/cqx-engine/engine';
    import { Profile, Report, Header } from '@addiscorp/cqx-engine/ui';
    import { answer } from '@addiscorp/cqx-engine/gh';
    assert.equal(policy.readers, 4);
    assert.equal(band(74), 'warn');
    assert.equal(toPath(parsePath('/o/r/abc1234f/packages/p/types', '#T', '')),
      '/o/r/abc1234f/packages/p/types#T');
    assert.equal(typeof Profile, 'function');
    assert.equal(typeof Report, 'function');
    assert.equal(typeof Header, 'function');
    assert.equal(typeof answer, 'function');
    const manifestURL = new URL(import.meta.resolve('@addiscorp/cqx-engine/package.json'));
    const manifest = JSON.parse(await readFile(manifestURL, 'utf8'));
    for (const [name, entry] of Object.entries(manifest.exports)) {
      await access(new URL(import.meta.resolve('@addiscorp/cqx-engine' + name.slice(1))));
      for (const file of typeof entry === 'string' ? [entry] : Object.values(entry)) {
        await access(new URL(file, manifestURL));
      }
      console.log('packed export resolves: @addiscorp/cqx-engine' + name.slice(1));
    }
    console.log('Packed consumer imports engine, UI and GitHub proxy successfully.');
  `);
  execFileSync(process.execPath, ['check.mjs'], { cwd: consumer, stdio: 'inherit' });
} finally {
  await rm(work, { recursive: true, force: true });
}
