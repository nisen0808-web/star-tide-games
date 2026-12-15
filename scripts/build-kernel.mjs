import { readFile, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import ts from 'typescript';
import { project, worldRoot } from './world-root.mjs';

// Pull only pure functions from mixed server modules. Keep the original
// checkpoint repair, key ordering and deterministic scheduler, never SQL,
// account/session handling, the server API or Node file operations.
async function selectFunctions(file, names) {
  const source = await readFile(resolve(worldRoot, file), 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  return names.map(name => {
    const found = ast.statements.filter(s => ts.isFunctionDeclaration(s) && s.name?.text === name);
    if (found.length !== 1) throw new Error('Unexpected world-engine function: ' + file + '#' + name);
    return found[0].getText(ast);
  }).join('\n');
}

async function stepModule() {
  const parts = await Promise.all([
    selectFunctions('core/persistence-engine.js', ['repairLoadedWorld', 'repairEngineState', 'deleteTransientSetCaches']),
    selectFunctions('runtime/canonical-world.js', ['sortCapturedJson', 'canonicalizeWorldInPlace']),
    selectFunctions('storage/postgres/codec.js', ['detachedJson']),
    selectFunctions('runtime/durable-world-runtime.js', ['advanceDeterministicBatch']),
  ]);
  return `
    const { ensureRandomState } = require('@phyrex/core/random-engine');
    const { ensureWorldIdState } = require('@phyrex/core/world-id-engine');
    const { ensureSchedulerState } = require('@phyrex/core/system-scheduler-engine');
    const { createCultureBeliefFlowDeterministicKernel, runDeterministicSimulationTickWithCultureBeliefFlow }
      = require('@phyrex/core/culture-belief-flow-runtime-engine');
    function repairAccountSessionState() { throw new Error('This demo accepts offline worlds only'); }
    function runtimeError(code) { return new Error(code); }
    function databaseError(code, message) { return new Error(code + ': ' + message); }
    // Workers receive JSON seeds and snapshots. Use the upstream JSON path
    // on each tick (no Node Proxy detection required).
    function canonicalWorldCopy(world) { return sortCapturedJson(detachedJson(world)); }
    ${parts.join('\n')}
    module.exports = { advanceDeterministicBatch };
  `;
}

export async function bundleKernel(entryPath, { define = {}, globalName } = {}) {
  const engine = await realpath(worldRoot);
  const result = await build({
    absWorkingDir: project,
    entryPoints: [entryPath],
    write: false, bundle: true, format: 'iife', platform: 'browser',
    minify: true, target: 'es2020', define, globalName,
    alias: { '@phyrex': engine },
    plugins: [{
      name: 'phyrex-local-kernel',
      setup(builder) {
        builder.onResolve({ filter: /^phyrex-local-step$/ }, () => ({ path: 'step', namespace: 'local' }));
        builder.onLoad({ filter: /^step$/, namespace: 'local' }, async () => ({
          contents: await stepModule(), resolveDir: worldRoot, loader: 'js',
        }));
        builder.onResolve({ filter: /^crypto$/ }, ({ importer }) => {
          if (importer === resolve(engine, 'core/state-integrity-engine.js'))
            return { path: resolve(project, 'scripts/kernel-sha256.cjs') };
        });
        builder.onLoad({ filter: /state-integrity-engine\.js$/ }, async ({ path }) => ({
          // Browser worlds contain no Node buffers.
          contents: 'const Buffer = { isBuffer: () => false };\n' + await readFile(path, 'utf8'),
          loader: 'js',
        }));
      },
    }],
  });
  return result.outputFiles[0].text;
}
