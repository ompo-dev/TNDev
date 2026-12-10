export type Particle={x:number;y:number;vx:number;vy:number;angle:number;spin:number;size?:number;width?:number;height?:number;fragment?:boolean;scattered?:boolean};
export function captureScramble(particles:Particle[],width:number,height:number,limit=240){
 const clamp=(v:number)=>Math.max(0,Math.min(1,v));
 return particles.slice(0,limit).map(p=>({x:clamp(p.x/Math.max(1,width-(p.width??0))),y:clamp(p.y/Math.max(1,height-(p.height??0))),angle:((p.angle%360+540)%360)-180}));
}
// Sweep the entire path between touch samples, including the visual footprint.
// Fast swipes no longer tunnel through letters or require touching their pixels.
export function pushLetters(particles:Particle[],x:number,y:number,dx:number,dy:number,radius=136){
  return particles.map(p=>{
    const cx=p.x+(p.width??p.size??0)/2,cy=p.y+(p.height??p.size??0)/2;
    const ax=x-dx,ay=y-dy,len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/len)):0;
    const rx=cx-(ax+dx*t),ry=cy-(ay+dy*t),d=Math.hypot(rx,ry);
    const reach=(p.fragment?Math.min(radius,56):radius)+(p.size??Math.max(p.width??0,p.height??0))/2;
    if(d>=reach)return p;
    const strength=Math.pow(1-d/reach,.65),norm=Math.max(d,1);
    const split=p.fragment&&!p.scattered, w=p.width??0,h=p.height??0;
    return {...p,...(split?{scattered:true,width:w*.42,height:h*.42,x:p.x+w*.29,y:p.y+h*.29}:{}),vx:Math.max(-36,Math.min(36,p.vx+(dx*.42+rx/norm*7)*strength)),vy:Math.max(-36,Math.min(36,p.vy+(dy*.42+ry/norm*7)*strength)),spin:Math.max(-22,Math.min(22,p.spin+(dx-dy)*.9*strength))};
  });
}
export function stepLetters(particles:Particle[],width:number,height:number,dt=1){
 const result=particles.map(p=>{
   let x=p.x+p.vx*dt,y=p.y+p.vy*dt,vx=p.vx*Math.pow(.93,dt),vy=p.vy*Math.pow(.93,dt);
   const w=Math.max(0,width-(p.width??p.size??0)),h=Math.max(0,height-(p.height??p.size??0));
   if(x<0||x>w){x=Math.max(0,Math.min(w,x));vx*=-.55;}
   if(y<0||y>h){y=Math.max(0,Math.min(h,y));vy*=-.55;}
   return {...p,x,y,vx,vy,angle:p.angle+p.spin*dt,spin:p.spin*Math.pow(.91,dt)};
 });
 // Spatial hash + position-based collision constraints. Both letters and
 // media fragments participate, including resting particles and exact overlaps.
 const pw=(p:Particle)=>p.width??p.size??0,ph=(p:Particle)=>p.height??p.size??0;
 const cell=Math.max(12,...result.map(p=>Math.max(pw(p),ph(p))));
 for(let pass=0;pass<4;pass++){
  const grid=new Map<string,number[]>();
  for(let i=0;i<result.length;i++){
   const p=result[i],w=pw(p),h=ph(p);if(!w||!h)continue;
   const gx=Math.floor((p.x+w/2)/cell),gy=Math.floor((p.y+h/2)/cell);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    const bucket=grid.get((gx+dx)+','+(gy+dy));if(!bucket)continue;
    for(const j of bucket){
     const q=result[j],qw=pw(q),qh=ph(q);
     const rx=p.x+w/2-q.x-qw/2,ry=p.y+h/2-q.y-qh/2;
     const ox=(w+qw)/2-Math.abs(rx),oy=(h+qh)/2-Math.abs(ry);
     if(ox<=0||oy<=0)continue;
     const staticP=p.fragment&&!p.scattered,staticQ=q.fragment&&!q.scattered;
     if(staticP&&staticQ)continue;
     const horizontal=ox<oy||(Math.abs(ox-oy)<1e-6&&Math.abs(p.vx-q.vx)>=Math.abs(p.vy-q.vy)),axis=horizontal?'x':'y',v=horizontal?'vx':'vy';
     const sign=(horizontal?rx:ry)>=0?1:-1,sep=(horizontal?ox:oy)+.02;
     if(!staticP)p[axis]+=sep*sign*(staticQ?1:.5);
     if(!staticQ)q[axis]-=sep*sign*(staticP?1:.5);
     const closing=(p[v]-q[v])*sign;
     if(closing<0){const impulse=-closing*.65*sign;if(!staticP)p[v]+=impulse*(staticQ?2:1);if(!staticQ)q[v]-=impulse*(staticP?2:1);}
    }
   }
   const key=gx+','+gy;const bucket=grid.get(key);if(bucket)bucket.push(i);else grid.set(key,[i]);
  }
  for(const p of result){p.x=Math.max(0,Math.min(width-pw(p),p.x));p.y=Math.max(0,Math.min(height-ph(p),p.y));}
 }
 return result;
}
