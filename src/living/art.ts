// The island plate is painted once at logical resolution. Only the tide, sails,
// light, drifting particles and travelers are redrawn at the game frame rate.
type Pen = CanvasRenderingContext2D;
type Dye = string | CanvasGradient;
const { sin, cos, PI } = Math;
const skyBlue = '#cefbff';
function brush(c: Pen) {
  let seed = 796091;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function paint(fill: Dye, stroke = '', weight = 1) {
    c.fillStyle = fill;
    c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(); }
  }
  function p(fill: Dye, d: string, stroke = '', weight = 1) {
    const path = new Path2D(d);
    c.fillStyle = fill;
    c.fill(path);
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(path); }
  }
  function e(fill: Dye, x: number, y: number, a: number, b: number, angle = 0) {
    c.beginPath(); c.ellipse(x, y, a, b, angle, 0, 2 * PI); paint(fill);
  }
  function b(fill: Dye, x: number, y: number, w: number, h: number) {
    c.fillStyle = fill; c.fillRect(x,y,w,h);
  }
  function l(color: string, w: number, ...v: number[]) {
    c.beginPath(); c.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) c.lineTo(v[i],v[i+1]);
    c.lineWidth = w; c.strokeStyle = color; c.stroke();
  }
  function g(fill: Dye, ...v: number[]) {
    c.beginPath(); c.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) c.lineTo(v[i],v[i+1]);
    c.closePath(); paint(fill);
  }
  function grad(y0: number,y1: number,...colors:string[]) {
    const a = c.createLinearGradient(0,y0,0,y1);
    colors.forEach((v,i) => a.addColorStop(i / (colors.length - 1), v)); return a;
  }
  function light(x:number,y:number,radius:number, color:string) {
    const a = c.createRadialGradient(x,y,0,x,y,radius);
    a.addColorStop(0,color); a.addColorStop(1,color.slice(0,7)+'00');
    b(a,x-radius,y-radius,2*radius,2*radius);
  }
  return {r,p,e,b,l,g,grad,light};
}
function plate(c: Pen, village: boolean, cave:boolean) {
  const {r,p,e,b,l,g,grad,light} = brush(c);
  c.lineCap = c.lineJoin = 'round';
  function at(x:number,y:number,s:number,f:()=>void,flip=false) {
    c.save(); c.translate(x,y); c.scale(flip?-s:s,s); f(); c.restore();
  }
  function cloud(x:number,y:number,s:number) {
    at(x,y,s,()=>{
      for(let i=0;i<4;i++) e('#fffdf6ac', r()*300-60, -r()*10, 120*r()+36, 3*r()+1);
      for(let i=0;i<100;i++) {
        const a = r()*340, h = (1-Math.abs(a-158)/187) * (105+sin(a/25)*28);
        const t = -r()*h*.7, w = (7+r()*31)*Math.min(1,h/60);
        e(grad(t-w,t+w,'#fffef3','#fffeff','#d0eff8'),a,t,w*1.24,w*.92);
      }
      e('#d3f2facf',133,0,155,9);
      e('#fffded',55,-5,130,3);
    });
  }
  function bush(x:number,y:number,w:number,h:number,cool=false) {
    const colors = cool ? ['#084841','#116954','#308953','#73ad46','#bdd75d'] :
      ['#116d61','#2d904c','#5ba839','#99c938','#dce86b'];
    e(colors[0],x,y,w,h);
    for(let i=0;i<80;i++) {
      const u=r()*2-1, v=Math.sqrt(1-u*u)*r(), a=w*0.16*r()+2;
      e(colors[Math.floor(Math.max(0,Math.min(4,v*4.4-u*0.4+r())))], x+w*u,y-v*h,a,a*.68,r()*.8);
    }
  }
  function flowers(x:number,y:number,n:number,night=false) {
    for(let i=0;i<n;i++){
      const a=x+r()*70-35, h=9+r()*30, dx=(r()-.5)*25, yy=y-r()*14;
      l(night?'#30aeab':'#498341',1.4,a,yy,a+dx,yy-h);
      e(night?'#24aeae':'#a9ca3f',a+dx*.65+4,yy-h*.58,7,2.4,-.63);
      const col=night?'#82ffdd':r()>.55?'#ff7452':'#fff6bd';
      for(let j=0;j<4;j++) e(col,a+dx+cos(j*PI/2)*2.6,yy-h+sin(j*PI/2)*2.3,2.6,2.6);
      e(night?'white':'#ffbd2b',a+dx,yy-h,1.7,1.7);
    }
  }
  function palm(x:number,y:number,s:number,flip=false) {
    at(x,y,s,()=>{
      p('#5f3f33','M-25 0Q-10-179 90-318L108-314Q22-164 22 0Z');
      p('#cd8551','M-12 0Q1-174 91-316L105-315Q20-171 4 0Z');
      for(let i=0;i<23;i++){
        const t=i/23,a=99*t*t,h=-313*t;
        l('#5a3e35aa',3,a-17+8*t,h-10,a+14-5*t,h-3);
        l('#e9b767',2,a-9+4*t,h-6,a+4,h-3);
      }
      c.translate(96,-309);
      for(const [w,h,top] of [[-192,82,91],[175,137,75],[98,-60,92],[-110,-112,48],[-245,8,69],[223,31,95],[62,166,22],[-86,129,39],[161,77,58]]) {
        const side=Math.sign(w);
        const leaf=(t:number)=>[w*t,h*t-top*4*t*(1-t)];
        const base=h>95?'#075958':'#237950';
        for(let j=0;j<32;j++){
          const t=j/32,[u,v]=leaf(t),[u2,v2]=leaf(t+.05), k=(.24+.8*sin(t*PI))*(.55+r()*.52);
          g(base,u,v,u2,v2+2,u+side*43*k,v+73*k);
          g(j%5===2?'#82b733':h>95?'#1b874f':'#479c36',u,v-1,u2,v2,u+side*47*k,v+45*k);
          if(h<100)g('#93c540',u,v,u2,v2,u+side*21*k,v-15*k);
        }
        p('#0000','M0 0Q'+w*.5+' '+(h*.5-2*top)+' '+w+' '+h,'#d0d855',1.5);
      }
      for(let j=0;j<4;j++)e(j%2?'#76502f':'#ac7531',j*10-13,8+j%2*9,11,14,-.3);
    },flip);
  }
  function ocean(){
    b(grad(0,280,'#167ace','#3cbceb','#8cdef7','#fff7cc'),0,0,1280,720);
    light(365,65,305,'#fffcbc89');
    for(const [x,y,s] of [[-102,196,1.4],[156,220,.78],[492,221,.44],[822,199,1.52],[655,158,.66]]) cloud(x,y,s);
    for(let i=0;i<33;i++)e('#f1ffff72',r()*1280,r()*209,10+r()*70,.5+r()*1.5,-.04);
    for(const [x,y,s] of [[-35,259,1.4],[170,253,.76],[714,250,.62],[900,256,1.4]])at(x,y,s,()=>{
      p('#75b5c4','M0 4L48 -67 70 -57 117 -107 132 -102 139 -120 162 -113 194 -52 205 -71 217 -68 223 -36 240 -44 277 3Z');
      p('#579fae','M18 4L110-44 164-113 194-52 216-68 223-36 240-44 277 3Z');
      p('#82c8b6','M85-65L117-107 133-102 139-120 162-113 126-89 121-68 113-85Z');
      p('#4c9c9e','M0 5L51-14 109-12 134-23 210-26 262-5 321 4Z');
      for(let i=0;i<9;i++)e('#69b9a2',60+r()*155,-20-r()*6,11,5);
    });
    b(grad(252,403,'#2c91b8','#0eacc1','#54d6ca','#a4efda'),0,252,1280,194);
    l('#e5ffff',2,0,252,1280,252);
    for(let i=0;i<1140;i++){
      const t=r(),y=253+t*152,x=r()*1280;
      e(r()<.38?'#0876a131':'#d2fffa7e',x,y,1+r()*(6+t*23),.25+t*r()*1.45);
    }
    for(let i=0;i<98;i++) {
      const t=r();
      e('#fffbd4cb',449+(r()-.5)*t*385,257+t*110,r()*16,1.1);
    }
    at(508,261,.7,()=>{
      p('#376779','M-100 0L-51-18 -13-37 31-30 57-12 85-11 112 0Z');
      p('#439a7e','M-101 0L-35-31 3-35 35-27 61-18 90-8 43-14 10-25 8-12 -7-28 -39-17Z');
      g('#fbf3d5',-17,-30,-9,-112,9,-112,16,-30);
      g('#b5cfcf',4,-110,9,-112,16,-30,5,-30);
      g('#d94433',-11,-88,11,-88,13,-69,-13,-69);
      b('#304e68',-15,-118,30,7); b('#db4332',-10,-137,20,19);
      b('#284355',-7,-135,14,13);
      g('#243b51',-17,-137,0,-153,17,-137);
      l('#27384c',2,0,-151,0,-164);
      for (let i=0;i<3;i++) b('#274c62',-7,-44-i*24,4,8);
    });
    for(const [x,y,s] of [[671,280,.7],[729,271,.34],[241,304,.9],[987,288,.54]])at(x,y,s,()=>{
      e('#13678a56',0,6,48,5);
      g('#6b4342',-45,-11,50,-12,32,2,-28,1);
      g('#ffdf8d',-44,-11,49,-12,46,-8,-42,-7);
      l('#405969',2,0,-10,0,-95);
      p('#fff9d9','M-3-85Q-17-50-44-21L-3-23Z');
      p('#f27852','M3-78Q32-44 34-22L3-23Z');
      g('#f9f3c8',4,-88,4,-96,23,-93);
    });
  }
  function house(x:number,y:number,s:number,flip=false){
    at(x,y,s,()=>{
      e('#51392f48',137,12,194,22);
      b('#f9d895',0,-173,233,175);
      b('#af7859',179,-176,71,176);
      g('#8e4334',-10,-169,84,-276,182,-170);
      g('#ffe4aa',3,-171,84,-263,166,-171);
      b('#924738',178,-240,35,50);
      b('#cb7251',173,-259,25,41); b('#9b513c',169,-265,48,10);
      p('#914133','M81-274H172L269-170H172Z');
      for(let i=0;i<11;i++){
        const a=79+i*8.8, h=-275+9.5*i;
        for(let j=0;j<9;j++){
          const u=a+j*10.7;
          g(r()>.45?'#d65336':'#eb7443',u,h,u+10,h,u+18,h+9,u+8,h+9);
          l('#ffa964',1.4,u+3,h+1,u+10,h+8);
        }
      }
      l('#542f27',13,-21,-157,82,-276,184,-160,267,-160);
      l('#d36239',9,-21,-163,82,-282,184,-166,267,-166);
      l('#ffbc68',3,-20,-167,82,-286,185,-171,267,-171);
      l('#a55934',7,7,-172,170,-172);
      for(const u of [2,84,171,247]) b('#724133',u-4,u===84?-249:-168,8,u===84?246:168);
      b('#643830',62,-228,42,43); b('#286a7b',66,-224,34,34);
      l('#ffedbb',3,83,-224,83,-189); l('#ffedbb',3,66,-207,100,-207);
      for(const u of [13,96,189]){
        const side=u>185;
        b('#442e31',u,-145,side?42:64,side?65:66);
        b('#2b606a',u+4,-141,side?34:56,55);
        for(let a=1;a<3;a++) b('#ecc283',u+a*(side?13:20),-140,3,55);
        b('#e9c090',u,-112,side?42:63,4);
        b('#804433',u-3,-85,side?48:69,8);
      }
      b('#533331',11,-73,147,73); b('#263a42',21,-66,128,64);
      for(let i=0;i<10;i++) {
        const u=-18+i*20;
        g(i%2?'#fff4c4':'#dc5033',u+21,-93,u+40,-93,u+20,-59,u,-59);
        b(i%2?'#edce91':'#9d382a',u,-60,20,7);
        e(i%2?'#edce91':'#9d382a',u+10,-53,10,5);
      }
      b('#ad5432',0,-22,126,24); b('#eeb663',-3,-25,130,6);
      for(let j=0;j<24;j++) e(['#e84e27','#99b331','#ffa71c'][j%3],r()*106+2,-26-r()*9,6,5);
      for(const u of [-14,176])l('#734631',5,u,-66,u,3);
      b('#755039',-9,-4,265,7);
      for(let i=0;i<5;i++){
        const u=180+r()*70, h=-46+r()*35;
        b('#7a4930',u,h,32,32); b('#b98151',u+2,h+2,28,28);
        l('#ecc078',4,u+3,h+4,u+28,h+28);
      }
      bush(225,-12,33,22,true);
    },flip);
  }
  function shore(){
    ocean();
    p('#fffcdb','M0 343Q130 391 343 371T689 376T1042 372L1280 359V720H0Z');
    p(grad(345,690,'#cd985b','#ffecb5','#efd38c','#cd9c5f'),'M0 349Q130 401 343 382T689 385T1042 382L1280 368V720H0Z');
    for(let i=0;i<1550;i++) {
      const x=r()*1280,y=397+r()*245;
      e(r()>.6?'#a467342d':'#fff7cf85',x,y,r()*7,r()*1.5);
    }
    if(village){
      // Wooden quay, ships' moorings and promenade
      for(let i=0;i<15;i++){
        const x=6+95*i;
        b('#57372e',x,319,13,58);b('#ac7144',x,319,6,58);
        if(i) p('#0000','M'+(x-89)+' 329q47 33 95 0','#655044',3);
      }
      b('#584332',0,342,1280,34);
      for(let i=0;i<46;i++)b(i%3?'#d99854':'#fac079',i*29,341,27,14);
      b('#a37d60',0,365,1280,333);
      for(let j=0;j<10;j++) {
        const y=367+14*j+1.6*j*j, w=52+7*j, h=14+3.2*j;
        for(let x=(j%2?-w*.55:0);x<1280;x+=w) {
          const a=x+(x-640)*.002*j,hue=r();
          g(hue<.18?'#d3ad80':hue>.8?'#efd09d':'#e7c191',a,y,a+w-1,y,a+w-3,y+h,a-1,y+h);
          l('#ffe5b1',1.8,a+1,y+2,a+w-5,y+2);
          for(let i=0;i<4;i++)e('#84603b2c',a+r()*w,y+4+r()*(h-4),1.5+r()*4,.9);
        }
      }
      house(153,325,.58);house(269,341,.46);house(1127,321,.57,true);
      house(996,340,.57,true);
      palm(112,341,.94);palm(1080,337,.84,true);
      house(6,376,1.05);house(1266,375,1.08,true);
      for(const x of [309,948]){
        l('#663d2a',9,x,350,x,148);l('#df9b55',3,x-2,350,x-2,148);
        e('#f4ce6c',x,144,7,7);
      }
      p('#0000','M310 157Q600 241 948 157','#725046',1.8);
      for(let i=0;i<23;i++){
        const t=(i+.55)/23,u=310+580*t+58*t*t,v=157+168*t*(1-t);
        g(['#cf4135','#fff1b3','#269b95','#faa525'][i%4],u-10,v-2+4*t,u+10,v+2-4*t,u+2,v+22+r()*9);
      }
      for(const x of [300,965]){
        bush(x,366,57,28);flowers(x,368,19);
      }
    }else{
      for(let i=0;i<7;i++) {
        bush(i*52-17,385,72,50+r()*44,i%2===1);
        bush(1280-i*54,379,78,52+r()*54,i%2===0);
      }
      for(const [x,y,s,d] of [[213,346,.69,1],[992,345,.52,0],[1095,365,1.01,1],[53,386,1.04,0],[1248,416,1.27,1]])palm(x,y,s,!!d);
      for(const x of [241,314,956,1029]){bush(x,401,63,24); flowers(x,406,30);}
      for(let i=0;i<15;i++){
        const u=64+r()*1155,v=414+r()*121;
        e('#bd854b',u,v,7,3);e('#fff4dc',u-1,v-2,6,3,.2);
      }
    }
    // Shadows from the palms above the path
    c.globalAlpha=.13;
    for(let i=0;i<14;i++){
      e('#503a42',r()*212,r()*160+394,r()*143+30,6+r()*22,.24);
      e('#503a42',1280-r()*205,r()*161+383,r()*164+30,6+r()*21,-.22);
    }
    c.globalAlpha=1;
    for (let i=0;i<24;i++){
      const x=r()*1280,y=607+100*sin(PI*x/1280)+r()*50;
      bush(x,y,96,54,true);
      flowers(x,y-30,12);
    }
    for(let j=0;j<10;j++){
      const y=391+j*33;
      for(const x of [4+r()*31,1277-r()*31]){bush(x,y,48+r()*60,46,true);flowers(x,y-12,10);}
    }
    light(164,38,310,'#ffeca551');
  }
  function cavern(){
    b(grad(0,425,'#0c1b37','#10637c','#5ce6d9','#178493'),0,0,1280,720);
    light(650,209,270,'#bafff6e5');
    p('#328a96','M0 0H449L556 141 578 174 613 191 624 246 719 259 752 199 784 162 876 122 918 0H1280V380H0Z');
    p('#225571','M0 0H275L461 193 595 251 614 287 718 298 833 242 905 173 986 0H1280V380H0Z');
    for(let j=0;j<46;j++) {
      const x=r()*1280, u=262-110*Math.abs(x-660)/660;
      g(r()>.24?'#224963':'#0c3453',x,u-100*r(),x-27,340,x+34,340);
    }
    for(const [x,y,w] of [[486,165,40],[593,248,105],[803,217,27]]){
      b(grad(y,339,'#b7fff8','#43c8dc','#eaffff'),x,y,w,340-y);
      for(let k=0;k<15;k++) b('#d5ffff98',x+r()*w,y,r()*4,332-y);
      for(let i=0;i<30;i++) e('#b9fffda0',x+r()*w,331-r()*14,7+r()*22,10);
    }
    b(grad(322,443,'#349bac','#124a67','#2fa6bc'),0,322,1280,150);
    for(let i=0;i<340;i++)e('#bcffff5e',r()*1280,322+r()*65,2+r()*27,r()*2);
    p(grad(358,690,'#38677b','#283b60','#1c2346','#08112c'),'M0 348L365 360 488 379 634 387 810 372 971 366 1280 310V720H0Z');
    for(let i=0;i<205;i++) {
      const x=r()*1280,y=394+r()*284,k=r()*85+15;
      g(r()>.48?'#6dcbd21e':'#06102938',x,y,x+k,y-5,x+k*1.3,y+3,x+k*.23,y+6);
      l('#70dbe044',1,x,y,x+k,y-5);
    }
    function crystal(x:number,y:number,s:number,angle:number){
      at(x,y,s,()=>{
        c.rotate(angle);
        p(grad(-143,4,'#edffff','#44efdd','#197ca6','#113559'),'M-19 0L-21-102 3-143 21-99 18 1Z','#78fff9',1);
        g('#b0fcf4',-21,-102,3,-143,-2,-92);
        g('#39babf',3,-143,21,-99,-2,-92);
        g('#13549898',-2,-92,21,-99,18,0,1,0);
        l('#fff',1.8,-19,-83,-21,-102,3,-143);
        l('#81f2ff',1.3,-2,-92,0,-9);
        g('#ffffff84',-20,-72,-2,-91,-2,-78,-19,-57);
      });
    }
    function rocks(){
      p('#0a1730','M0 0H548L473 54 343 82 323 127 269 151 252 259 167 296 122 365 46 447 0 453Z');
      for(let i=0;i<22;i++){
        const a=r()*530,y=23+117*(1-a/530),k=40+r()*109;
        g('#142c4b',a,0,a+k*.52,y*.46,a+k*.17,y+k*.6,a-k*.23,y);
        g('#243959',a+k*.52,y*.46,a+k*.17,y+k*.6,a+k*.73,y*.2);
      }
      for(let i=0;i<9;i++){
        const x=i*33, y=418-i*8;
        light(x,y-59,170,'#00ffe245');
        crystal(x,y,i===5?1.46:r()+.23,r()*.95-.29);
        crystal(x+11,y+.7,r()*.45+.18,r()*1.6-.8);
      }
      for(let j=0;j<54;j++){
        const x=r()*305, y=420-x*.14+r()*21, w=8+r()*52;
        g('#0b1d3f',x-w,y,x,y-w*.53,x+w,y-w*.16,x+w*.7,y+7,x,y+9);
        g('#287384',x-w,y,x,y-w*.53,x+w,y-w*.16,x-w*.12,y-w*.28);
      }
      flowers(196,433,18,true);flowers(323,403,16,true);
    }
    rocks();at(1280,0,1,rocks,true);
    for(let i=0;i<17;i++){
      g('#91ffeb10',539+r()*195,0,691+r()*188,0,482+r()*112,546,360+r()*130,553);
    }
    for(let i=0;i<43;i++){
      const x=r()*1280;
      crystal(x,780,.5+r()*.78-.47*sin(PI*x/1280),r()*1.4-.7);
    }
    for (let i=0;i<4;i++) {
      crystal(i*16,618,.3+r()*.7,.24*i);
      crystal(1280-i*14,591,.5+r()*.74,-.23*i);
    }
    light(643,82,295,'#70fbf742');
  }
  if(cave)cavern();else shore();
}
const cache = new Map<string,HTMLCanvasElement>();
export function drawLandscape(ctx: Pen, place:string, time:number):void {
  const cave=place==='echo_cave',village=place!=='palm_beach'&&!cave;
  const key=cave?'cave':village?'village':'beach';
  let img=cache.get(key);
  if(!img){
    img=document.createElement('canvas');img.width=1280;img.height=720;
    plate(img.getContext('2d')!,village,cave);
    cache.set(key,img);
  }
  ctx.drawImage(img,0,0);
  ctx.save();
  const {l,e,r,light}=brush(ctx);
  for (let i=0;i<100;i++){
    const t=i*4.554+time*(.85+r());
    const x=384+r()*475+sin(t)*7,y=(cave?333:274)+r()*60;
    e('#fffbdc95',x,y,Math.max(.02,(1+cos(t))*6),.71);
  }
  if(!cave) for(let i=0;i<7;i++){
    const x=300+(160+i*279+time*24)%787,y=116+sin(i*12.3)*36+8*sin(time+i),k=6+3*sin(i);
    const a=sin(time*4+i)*k*.46;
    l('#244661ba',1.65,x-k,y-a,x-3,y,x,y+2,x+4,y-1,x+k,y-a);
  }
  for(let j=0;j<(cave?70:28);j++){
    const x=100+r()*1080+sin(time*.7+j)*12,y=551-(r()*431+time*(6+10*r()))%437;
    ctx.globalAlpha=.43+.38*sin(j+time*1.6);
    if(cave)light(x,y,10,'#6effee80');
    e(cave?skyBlue:'#fff8b7',x,y,1.3,1.8,.56);
  }
  ctx.restore();
}

// Feet are at local (0,0). Limbs swing around the hip and shoulder so the
// planted foot stays on the contact plane during the weight transfer.
export function drawTraveler(ctx:Pen,x:number,y:number,time:number,walking:boolean,facing:number,role:'hero'|'villager'):void {
  const c=ctx, {p,e,l,g,b}=brush(c), hero=role==='hero';
  const ink='#202137', hair=hero?'#253049':'#753d32', high=hero?'#425576':'#b76539';
  const cloth=hero?'#ffc442':'#48bfa7',shade=hero?'#db722a':'#167a79';
  const scarf=hero?'#ec3532':'#f0dfad', fold=hero?'#9e2033':'#ca8a43';
  const leg=walking?sin(time*12):0, bob=walking?Math.abs(leg)*3:sin(time*2.7)*.9;
  c.save();c.translate(x,y);const scale=hero?1.09:1;
  c.scale((facing<0?-1:1)*scale,scale);c.lineCap=c.lineJoin='round';
  e('#11243533',-3,0,33,7);e('#19233859',0,-1,22,3.6);
  function boot(dir:number){
    const a=dir*leg, u=dir*7+17*a, h=-Math.max(0,dir*cos(time*12))*(walking?8:0);
    c.save();c.translate(dir*5,-38-bob);
    const dx=u-dir*5,dy=38+bob+h;
    l(ink,16,0,0,dx*.5+2,dy*.5,dx,dy-8);
    l(dir===1?'#3b5175':'#28354e',12,0,0,dx*.5+2,dy*.5,dx,dy-8);
    l('#7694ac',2.6,dx*.49+6,dy*.53,dx*.49+1,dy*.49);
    c.translate(dx,dy);
    p('#733e36','M-7-17H7L6-10Q16-7 13-1H-7Z',ink,2);
    b('#ad623b',-6,-16,12,4);l('#f4bb56',2,-3,-14,1,-14);
    l(ink,3,-6,-1,13,-1);c.restore();
  }
  boot(-1);boot(1);
  c.translate(0,-bob);
  const sail=sin(time*4)*3;
  c.save();c.translate(-10,-68);c.rotate(.07*sin(2.4*time));
  g(fold,0,-2,-25,5,-43,25+sail,-28,20+sail,-29,26+sail,-9,11,1,8);
  g(scarf,1,-3,-25,2,-51,10+sail,-40,14+sail,-45,18+sail,-18,12,-1,6);
  l('#fff8d27a',2,-13,2,-29,7,-39,9+sail);c.restore();
  function sleeve(dir:number){
    c.save();c.translate(dir*12,-61);
    c.rotate(dir*leg*.88+dir*.22);
    p('#93603c','M-6 10L-7 26Q-8 35-2 36Q6 37 6 29L6 11Z',ink,2);
    p(dir===1?cloth:shade,'M-6 0Q-1-9 6-3L8 17L-8 18Z',ink,2);
    b('#394462',-8,14,16,7);b('#fed562',-8,15,15,2);
    e('#f3ae74',-1,29,5,5);l('#f6da9b',2,2,26,4,29);c.restore();
  }
  sleeve(1);
  p('#905034','M-12-61H-22Q-29-58-26-42L-19-36H-11Z',ink,2);
  p(cloth,'M-12-68L11-67L17-42L15-34L-1-36L-12-33L-18-36L-15-60Z',ink,2.2);
  g(shade,-14,-60,-3,-50,8,-38,-15,-36);
  p('#24334e','M1-63L11-64L14-36L4-37Z');
  l('#fff5b2',2.4,2,-59,4,-38);
  b('#522e29',-15,-44,30,6);b('#edb851',4,-44,8,6);b('#463138',6,-43,5,3);
  l('#734334',3,-11,-64,9,-42);
  b('#a45830',-15,-45,10,11);b('#f3af50',-14,-44,8,4);
  sleeve(-1);
  c.translate(0,-.65*sin(2.7*time));
  p(hair,'M-17-73L-26-81L-22-82L-29-94L-23-93Q-25-110-8-113L-11-117L1-114Q15-119 22-106L29-101L23-101L27-94L19-78L9-69Z',ink,2.5);
  p('#f0ab78','M-16-89L-3-104 18-101 20-85 23-82 20-81Q20-73 7-69L-4-70L-12-77Q-21-75-20-83Q-19-87-16-86Z',ink,1.9);
  p('#ffdcab','M-8-89L14-102 19-90 19-85 21-83 18-82 18-77Q11-68 4-72L-6-78Z');
  e('#e9866a9a',-1,-80,4,1.8);e('#d67558',-14,-81,2,3,-.6);
  for(const [u,k] of [[4,1],[16,.61]]){
    c.save();c.translate(u,-86);c.scale(k,1);
    e('#fff9e7',0,0,4.4,5.4);
    e(ink,1,0,3.5,5.5);e(hero?'#398890':'#cc7d38',1,2.4,2.4,2.4);
    e('#141e34',1,-.6,2.3,3.1);e('#fff',-.33,-2,1.3,1.45);
    l('#301f26',2,-5,-5,1,-6,4,-5);
    l('#443026',1.3,-4,-9,3,-8);
    c.restore();
  }
  p('#0000','M8-76Q11-74 14-77','#9c4739',1.1);
  p(hair,'M-24-94L-27-103L-22-100L-25-110L-19-107Q-10-118 6-113L17-118L15-112L26-110L22-106L28-98L17-101L21-94L11-100L8-94L7-101L-5-90L-3-98L-12-84L-16-92L-20-87Z',ink,1.8);
  g(high,-21,-101,-16,-107,-14,-104,-11,-109,1,-111,-4,-107,4,-107,-6,-103,-7,-106,-15,-100,-15,-103);
  l('#ffffff6d',1.6,-15,-110,-7,-112,1,-112);
  if(!hero){
    p('#e9c080','M-22-99Q-23-117 0-117Q20-117 22-99Z',ink,2);
    b('#8e4333',-22,-105,44,6);e(ink,3,-100,33,4.8);e('#ffde97',3,-101,32,3.4);
  }
  p(scarf,'M-16-75Q-8-69 12-70L15-65L11-59Q-6-61-18-66Z',ink,2);
  g(fold,-16,-70,-1,-64,11,-64,9,-60,-16,-67);
  l('#fff4d07f',1.5,-11,-71,-4,-69,6,-68);
  c.restore();
}
