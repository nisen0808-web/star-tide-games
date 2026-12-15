import {WorldHttpError} from '../engine/world-http';
import type {WorldPort,WorldIntent,WorldReceipt,WorldView} from '../engine/world-types';
declare const WORLD_WORKER:string;

export interface IslandView extends WorldView {
  island?: {lit:boolean;trial:boolean;herbs:boolean;population:number;catchUp:number;stock:Record<string,number>;
    trades:{tick:number;amount:number}[]};
}
export class LocalPort implements WorldPort {
  private worker:Worker;
  private id=0;
  private requests=new Map<number,{ok:(v:any)=>void;fail:(e:Error)=>void}>();
  private failed=false;
  constructor(){
    const url=URL.createObjectURL(new Blob([WORLD_WORKER],{type:'text/javascript'}));
    this.worker=new Worker(url);
    URL.revokeObjectURL(url);
    this.worker.onerror=()=>{
      this.failed=true;
      this.requests.forEach(r=>r.fail(Error('worker_failed')));
      this.requests.clear();
    };
    this.worker.onmessage=({data})=>{
      const q=this.requests.get(data.key);
      if(!q)return;
      this.requests.delete(data.key);
      if(data.ok)q.ok(data.data);
      else if(data.error==='world_changed_in_other_tab')q.fail(new WorldHttpError('world_revision_changed',409));
      else if(data.error==='expired_receipt')q.fail(new WorldHttpError('expired_receipt',410));
      else q.fail(data.error==='command_not_found'?new WorldHttpError('command_not_found',404):Error(data.error));
    };
  }
  private request<T>(method:string,input?:unknown):Promise<T>{
    return new Promise((resolve,reject)=>{
      if(this.failed) return reject(Error('worker_failed'));
      const key=++this.id;
      const timeout=setTimeout(()=>{this.requests.delete(key);reject(Error('timeout'));},30000);
      this.requests.set(key,{ok:v=>{clearTimeout(timeout);resolve(v);},fail:e=>{clearTimeout(timeout);reject(e);}});
      this.worker.postMessage({key,method,input});
    });
  }
  read(){return this.request<IslandView>('read');}
  receipt(id:string){return this.request<WorldReceipt>('receipt',id);}
  submit(input:WorldIntent){return this.request<WorldReceipt>('submit',input);}
  recover(revision:number, mode:'succeed'|'restart'){
    return this.request<IslandView>('recover',{revision,mode});
  }
}
