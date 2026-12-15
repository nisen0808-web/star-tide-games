import {Game, MapScene, projectLocation, type Bindings, type GameDef, type Place} from '../engine';
import {drawLandscape,drawTraveler} from './art';
import {makeTrial} from './trial';
import type {IslandView} from './local-port';

type UIAction=(what:string,person?:Place)=>void;
const terrain = {grid:['.'.repeat(21),'.'.repeat(21),'.'.repeat(21),'.'.repeat(21)],
  legend:{'.':{ground:'path'}},music:'swell',battleBg:''};
const mapFrom=(view:IslandView,ui:UIAction)=>projectLocation(view,{
  floor:terrain,
  person:(p,i)=>i>=3?null:{id:'person:'+p.id,x:[14,5,18][i],y:[1,0,2][i],solid:false,
    script:async()=>ui('talk',p)},
  exit:(p,i)=>i>1?null:{id:'exit:'+p.id,x:i?20:0,y:2,trigger:'touch',script:async()=>ui('travel',p)},
});

export function makeScene(v:IslandView,mount:HTMLElement,ui:UIAction) {
  const map=mapFrom(v,ui);
  const def:GameDef={
    title:'雾帆港',subtitle:'守灯人',version:'1',saveKey:'phyrex-living-settings',
    actors:{},skills:{},combos:[],items:{},enemies:{},tiles:{path:{id:'path'}},
    maps:{[map.id]:map},titleBg:'',titleMusic:'',intro:async()=>{},newGame:()=>{},
    music:{swell:{bpm:78,loop:true,voices:[
      {wave:'sine',vol:.073,notes:'D5:1 A4:2 -:1 E5:1 D5:1 A4:2 G4:2 -:1 A4:1 B4:2 -:2'},
      {wave:'triangle',vol:.038,notes:'D3:4 B2:4 G2:4 A2:4'}]}},
    art:{tile:()=>null,drawProp(){},drawSprite(){},drawPortrait(){},drawEnemy(){},drawBackground(){},drawPanel(){}}
  };
  const game=new Game(def,mount);
  game.state.map=map.id;game.state.x=10;game.state.y=2;game.state.dir='right';
  const scene=new IslandScene(game);
  scene.ui=ui;
  scene.sync(v);
  game.reset(scene);
  game.start();
  return scene;
}

export class IslandScene extends MapScene {
  // 动态世界有独立菜单和存档，不能进入经典 RPG 的标题与读档界面。
  protected override openMenu() {}
  ui!:UIAction;
  blocked=false;
  private go?:[number,number];
  private people:Place[]=[];
  private exits:Place[]=[];
  private lit=false;
  private flipX=1;
  private simulated?:'left'|'right'|'up'|'down';
  readonly bindings:Bindings={ArrowRight:'right',ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
  sync(v:IslandView){
    const next=mapFrom(v,this.ui);
    this.lit=!!v.island?.lit;
    this.people=v.surroundings.people.filter(p=>!p.current).slice(0,3);
    this.exits=v.surroundings.neighbors.slice(0,2);
    this.game.def.maps[next.id]=next;
    if(this.map.id!==next.id){
      this.go=undefined;
      this.load(next.id,10,2);
      return;
    }
    // The island uses a fixed floor and stationary, non-blocking markers.
    // Update the scripts even when just a name changes. Loading the whole
    // map would lose the click destination and snap a half-finished step.
    this.map=next;
    this.ents=next.entities.map(def=>({
      def,x:def.x,y:def.y,fx:def.x,fy:def.y,dir:def.dir??'down',
      active:true,mt:1,wanderT:0,
    }));
  }
  async challenge(power:number,defense:number,onPause:(paused:boolean)=>void){
    this.go=undefined;
    return this.api.action(()=>makeTrial(power,defense,onPause),{hz:60,canEscape:true});
  }
  onTap(x:number,y:number){
    if(this.blocked)return true;
    for(let i=0;i<this.people.length;i++){
      const [cx,cy]=this.person(i);
      if(Math.abs(x-cx)<72 && y<cy+15 && y>cy-190){this.ui('talk',this.people[i]);return true;}
    }
    if(y>325&&y<535&&x<155&&this.exits[0])this.ui('travel',this.exits[0]);
    else if(y>325&&y<535&&x>1125&&this.exits[1])this.ui('travel',this.exits[1]);
    else this.go=[Math.round(Math.max(0,Math.min(20,(x-140)/50))),Math.round(Math.max(0,Math.min(3,(y-410)/44)))];
    return true;
  }
  update(dt:number){
    const input=this.game.input;
    if(this.simulated)input.release(this.simulated,'walk');
    this.simulated=undefined;
    if(this.blocked){this.go=undefined;return;}
    if(input.down('left')||input.down('right')||input.down('up')||input.down('down'))this.go=undefined;
    if(this.go){
      const dx=this.go[0]-this.player.x,dy=this.go[1]-this.player.y;
      if(!dy&&!dx)this.go=undefined;
      else {
        this.simulated=dy?dy<0?'up':'down':dx<0?'left':'right';
        input.press(this.simulated,'walk');
      }
    }
    super.update(dt);
    if(this.player.dir==='left')this.flipX=-1;
    if(this.player.dir==='right')this.flipX=1;
  }
  private person(i:number){
    const e=this.ents[i];
    return [140+e.x*50,410+e.y*44];
  }
  draw(c:CanvasRenderingContext2D){
    const t=this.game.time;
    drawLandscape(c,this.map.id,t);
    if(this.lit&&this.map.id==='island_village'){
      c.save();
      const glow=c.createRadialGradient(508,171,3,508,171,48+Math.sin(t*3)*6);
      glow.addColorStop(0,'#fffbe2');glow.addColorStop(.26,'#ffd357ac');glow.addColorStop(1,'#ffac3600');
      c.fillStyle=glow;c.fillRect(450,113,116,116);
      c.fillStyle='#fffbc5';c.fillRect(503,166,10,9);
      const reach=Math.sin(t*1.4)*355;
      c.globalAlpha=Math.abs(reach)/1100;
      c.beginPath();c.moveTo(508,171);c.lineTo(508+reach,130);c.lineTo(508+reach,202);c.fill();
      c.restore();
    }
    const p=this.player,m=this.stepProgress;
    const x=140+(p.fx+(p.x-p.fx)*m)*50,y=410+(p.fy+(p.y-p.fy)*m)*44;
    function label(txt:string,cx:number,cy:number,gold=false){
      c.save();c.textAlign='center'; c.font='bold 16px "Microsoft YaHei",sans-serif';
      const w=Math.min(170,c.measureText(txt).width+34);
      c.fillStyle=gold?'#ffdc8f':'#0a2734ec';
      c.beginPath();c.roundRect(cx-w/2,cy-22,w,33,10);c.fill();
      c.fillStyle=gold?'#173847':'#ffe6a7';c.fillText(txt,cx,cy,149);c.restore();
    }
    if(this.go){
      c.strokeStyle='#fffac7';c.lineWidth=3;c.beginPath();
      c.ellipse(140+this.go[0]*50,410+this.go[1]*44,14,6,0,0,7);c.stroke();
    }
    this.people.forEach((a,i)=>{
      const [cx,cy]=this.person(i);
      drawTraveler(c,cx,cy,t,false,cx>x?-1:1,'villager');
      label(a.name||a.id,cx,cy-144+Math.sin(t*2)*2);
    });
    drawTraveler(c,x,y,t,m<1,this.flipX,'hero');
    c.fillStyle='#ffe480';c.beginPath();const z=y-147+Math.sin(t*3)*3;
    c.moveTo(x-7,z);c.lineTo(x+7,z);c.lineTo(x,z+8);c.fill();
    this.exits.forEach((a,i)=>label(i?(a.name||a.id)+'  ›':'‹  '+(a.name||a.id),i?1190:90,427,true));
    if(this.lit&&this.map.id==='island_village'){
      c.save();c.globalCompositeOperation='lighter';
      for(let i=0;i<62;i++){
        const py=575-((t*23+i*61)%570);
        c.globalAlpha=.68+.24*Math.sin(t*2+i);
        c.fillStyle='#ffcd69';c.shadowBlur=12;c.shadowColor='#ffb638';
        c.beginPath();c.arc((i*163)%1270+Math.sin(i+t)*7,py,2+i%3,0,7);c.fill();
      }
      c.restore();
    }
  }
}
