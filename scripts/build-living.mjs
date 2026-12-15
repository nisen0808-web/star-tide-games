import { build } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { project,worldRoot } from './world-root.mjs';
import { bundleKernel } from './build-kernel.mjs';
import { seedIsland } from './seed-island.mjs';
import { existsSync } from 'node:fs';
if(!existsSync(resolve(worldRoot,'index.js')))throw Error('Missing Phyrex world-engine. Run git submodule update --init or set PHYREX_WORLD_DIR.');
const seed=JSON.stringify(seedIsland());
const worker=await bundleKernel('scripts/local-worker.cjs',{define:{WORLD_SEED_JSON:JSON.stringify(seed)}});
const built=await build({absWorkingDir:project,entryPoints:['src/living/main.ts'],
  define:{WORLD_WORKER:JSON.stringify(worker)},format:'iife',target:'es2022',platform:'browser',
  minify:true,bundle:true,write:false});
const html=await readFile(resolve(project,'src/living/index.html'),'utf8');
const js=built.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const out=resolve(project,'dist-living');
await mkdir(out,{recursive:true});
const page=html.replace('<!--app-->',()=>'<script>'+js+'</script>');
await writeFile(resolve(out,'index.html'),page);
console.log('Phyrex Engine | dist-living/index.html |',Buffer.byteLength(page),'bytes');
