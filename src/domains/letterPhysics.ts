export type Particle={x:number;y:number;vx:number;vy:number;angle:number;spin:number};
export function captureScramble(particles:Particle[],width:number,height:number,random=Math.random){
 const clamp=(v:number)=>Math.max(0,Math.min(1,v));
 return Array.from({length:240},(_,i)=>{const p=particles[i];return p?{x:clamp(p.x/Math.max(1,width)),y:clamp(p.y/Math.max(1,height)),angle:((p.angle%360+540)%360)-180}:{x:random(),y:random(),angle:random()*360-180};});
}
export function pushLetters(particles:Particle[],x:number,y:number,dx:number,dy:number,radius=84){
  return particles.map(p=>{
    const rx=p.x-x,ry=p.y-y,d=Math.hypot(rx,ry);
    if(d>=radius)return p;
    const strength=(1-d/radius),norm=Math.max(d,1);
    return {...p,vx:p.vx+(dx*.42+rx/norm*7)*strength,vy:p.vy+(dy*.42+ry/norm*7)*strength,spin:p.spin+(dx-dy)*.9*strength};
  });
}
export function stepLetters(particles:Particle[],width:number,height:number,dt=1){
 return particles.map(p=>{
   let x=p.x+p.vx*dt,y=p.y+p.vy*dt,vx=p.vx*Math.pow(.93,dt),vy=p.vy*Math.pow(.93,dt);
   if(x<0||x>width){x=Math.max(0,Math.min(width,x));vx*=-.55;}
   if(y<0||y>height){y=Math.max(0,Math.min(height,y));vy*=-.55;}
   return {x,y,vx,vy,angle:p.angle+p.spin*dt,spin:p.spin*Math.pow(.91,dt)};
 });
}
