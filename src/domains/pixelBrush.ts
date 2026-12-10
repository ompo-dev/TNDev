export type PixelGrid={width:number;height:number;data:Uint8Array};
export function swapPixels(grid:PixelGrid,x:number,y:number,radius:number,random=Math.random){
 const {width,height,data}=grid;const cells:number[]=[];
 for(let j=Math.max(0,Math.floor(y-radius));j<Math.min(height,Math.ceil(y+radius));j++)for(let i=Math.max(0,Math.floor(x-radius));i<Math.min(width,Math.ceil(x+radius));i++)if((i-x)**2+(j-y)**2<=radius**2)cells.push((j*width+i)*4);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(random()*(i+1)),a=cells[i],b=cells[j];for(let c=0;c<4;c++){const t=data[a+c];data[a+c]=data[b+c];data[b+c]=t;}}
 return cells.length;
}
export function markNoiseRange(mask:boolean[],from:number,to:number,radius=2){const a=Math.max(0,Math.floor(Math.min(from,to))-radius),b=Math.min(mask.length-1,Math.ceil(Math.max(from,to))+radius);for(let i=a;i<=b;i++)mask[i]=true;return mask;}
export function meterPeak(db:number){return Number.isFinite(db)?Math.min(1,Math.max(0,10**(db/20))):0;}
export function binPeaks(samples:number[],bins=68){return Array.from({length:bins},(_,i)=>{let peak=0;for(let j=Math.floor(i*samples.length/bins);j<Math.min(samples.length,Math.ceil((i+1)*samples.length/bins));j++)peak=Math.max(peak,samples[j]);return peak;});}
