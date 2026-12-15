import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export const project = fileURLToPath(new URL('../', import.meta.url));
export const worldRoot = resolve(project, process.env.PHYREX_WORLD_DIR || 'vendor/Phyrex/world-engine');
export const worldRevision = '8e504905e2f9e9bd1d1b61c6a5828c1ef5fe816e';
