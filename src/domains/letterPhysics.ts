export type Particle={x:number;y:number;vx:number;vy:number;angle:number;spin:number;size?:number};
export function captureScramble(particles:Particle[],width:number,height:number){
 const clamp=(v:number)=>Math.max(0,Math.min(1,v));
 return particles.slice(0,240).map(p=>({x:clamp(p.x/Math.max(1,width)),y:clamp(p.y/Math.max(1,height)),angle:((p.angle%360+540)%360)-180}));
}
// Sweep the entire path between touch samples, including the visual footprint.
// Fast swipes no longer tunnel through letters or require touching their pixels.
export function pushLetters(particles:Particle[],x:number,y:number,dx:number,dy:number,radius=136){
  return particles.map(p=>{
    const cx=p.x+(p.size??0)/2,cy=p.y+(p.size??0)/2;
    const ax=x-dx,ay=y-dy,len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/len)):0;
    const rx=cx-(ax+dx*t),ry=cy-(ay+dy*t),d=Math.hypot(rx,ry);
    const reach=radius+(p.size??0)/2;
    if(d>=reach)return p;
    const strength=Math.pow(1-d/reach,.65),norm=Math.max(d,1);
    return {...p,vx:p.vx+(dx*.42+rx/norm*7)*strength,vy:p.vy+(dy*.42+ry/norm*7)*strength,spin:p.spin+(dx-dy)*.9*strength};
  });
}
export function stepLetters(particles:Particle[],width:number,height:number,dt=1){
 return particles.map(p=>{
   let x=p.x+p.vx*dt,y=p.y+p.vy*dt,vx=p.vx*Math.pow(.93,dt),vy=p.vy*Math.pow(.93,dt);
   const w=Math.max(0,width-(p.size??0)),h=Math.max(0,height-(p.size??0));
   if(x<0||x>w){x=Math.max(0,Math.min(w,x));vx*=-.55;}
   if(y<0||y>h){y=Math.max(0,Math.min(h,y));vy*=-.55;}
   return {...p,x,y,vx,vy,angle:p.angle+p.spin*dt,spin:p.spin*Math.pow(.91,dt)};
 });
}
