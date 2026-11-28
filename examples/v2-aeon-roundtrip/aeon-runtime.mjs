import { readFile } from 'node:fs/promises';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const siblingRoot = fileURLToPath(new URL('../../../aeon/implementations/typescript/', import.meta.url));

// Resolve SANSA from the SDK's installed graph. Query value metadata is
// module-local, so evaluation and metadata access must share one instance.
export async function loadAeon() {
  const root = process.env.AND_AEON_TYPESCRIPT_ROOT || siblingRoot;
  const entry = (name, file = 'index') => pathToFileURL(path.resolve(root, 'packages', name, 'dist', `${file}.js`));
  const sdk = entry('sdk', 'sansa');
  try {
    const manifestPath = findPackageJSON('@altopelago/sansa', sdk);
    if (!manifestPath) throw new Error('The SDK has no installed SANSA package.');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const loadSansa = (subpath) => import(new URL(manifest.exports[subpath].import, pathToFileURL(manifestPath)).href);
    const [
      { tokenize }, { parse }, { readAeonNamespace }, { evaluateQuery, resolveAddress },
      { getQueryValueMetadata, getQueryObjectFieldMetadata },
    ] = await Promise.all([
      import(entry('lexer').href), import(entry('parser').href), import(sdk.href),
      loadSansa('.'), loadSansa('./query-metadata'),
    ]);
    const { namespace } = readAeonNamespace('<document("probe")>');
    const probe = resolveAddress('$.document[0]', namespace);
    if (!probe.ok || probe.bindings[0]?.value !== 'probe'
      || typeof getQueryValueMetadata !== 'function' || typeof getQueryObjectFieldMetadata !== 'function') {
      throw new Error('Expected intrinsic AEON node paths and SANSA query metadata.');
    }
    return { tokenize, parse, readAeonNamespace, evaluateQuery, resolveAddress, getQueryValueMetadata, getQueryObjectFieldMetadata };
  } catch (cause) {
    throw new Error('Set AND_AEON_TYPESCRIPT_ROOT to the built AEON TypeScript candidate described in the round-trip example README.', { cause });
  }
}
