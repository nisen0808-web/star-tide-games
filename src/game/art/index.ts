// 《星潮遗歌》美术入口：把各类画法拼成引擎要的 ArtProvider

import type { ArtProvider } from '../../engine/types';
import { objectSize, tile } from './tiles';
import { drawPortrait, drawSprite } from './chars';
import { drawEnemy } from './enemies';
import { drawBackground, drawPanel, drawProp } from './scenery';
import { withImages } from './images';

// 代码绘制的版本作为底，src/assets/ 里有图片的部分会被图片替换
export const art: ArtProvider = withImages({ tile, objectSize, drawProp, drawSprite, drawPortrait, drawEnemy, drawBackground, drawPanel });
