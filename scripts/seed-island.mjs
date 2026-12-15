import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { worldRoot } from './world-root.mjs';

export function seedIsland() {
  const require=createRequire(import.meta.url);
  const engine=require(resolve(worldRoot,'index.js'));
  const pack=structuredClone(require(resolve(worldRoot,'templates/tiny-island.json')));
  const t=pack.templates[0];
  t.seedTicks=0;
  t.starterShops=['island_village'];
  t.definition.locations.forEach((l,i)=>{ l.name=['雾帆港','棕榈湾','回声洞'][i]; });
  t.definition.entities.forEach((p,i)=>{ p.name=['守灯人 · 澈','巡岸员 · 遥','采矿人 · 岩'][i]; });
  t.definition.organizations[0].name='雾帆议会';
  const world=engine.createEngineWorldFromTemplate(pack);
  engine.createPlayerCharacter(world,'observer',{locationId:'island_village',name:'旅人',resources:{currency:10}});
  engine.defineItem(world,{id:'tide_compass',name:'潮汐罗盘',slot:'accessory',type:'equipment',
    price:120,stats:{power:4,defense:3,speed:3},stackable:false});
  if(world.accounts || world.sessions) throw Error('Offline templates cannot include accounts or sessions');
  return world;
}
