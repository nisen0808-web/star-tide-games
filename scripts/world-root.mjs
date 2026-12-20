import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export const project = fileURLToPath(new URL('../', import.meta.url));
export const worldRoot = resolve(project, process.env.PHYREX_WORLD_DIR || 'vendor/Phyrex/world-engine');
export const worldRevision = 'e97797d248803f9d85fadc78785280793308dbee';
