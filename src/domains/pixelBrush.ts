// Bounded coverage grid. Swept brush marks a region without decoding or modifying the photo.
export const BLUR_COLS=48,BLUR_ROWS=34;
export function createBlurMask(){return new Uint8Array(BLUR_COLS*BLUR_ROWS);}
export function paintBlur(mask:Uint8Array,width:number,height:number,x0:number,y0:number,x1:number,y1:number,radius=28){
 if(width<=0||height<=0)return false;
 const dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy;let changed=false;
 for(let row=0;row<BLUR_ROWS;row++)for(let col=0;col<BLUR_COLS;col++){const i=row*BLUR_COLS+col;if(mask[i])continue;const x=(col+.5)*width/BLUR_COLS,y=(row+.5)*height/BLUR_ROWS,t=len?Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/len)):0;if((x-x0-t*dx)**2+(y-y0-t*dy)**2<=radius**2){mask[i]=1;changed=true;}}
 return changed;
}
export function blurPath(mask:Uint8Array,width:number,height:number){const cw=width/BLUR_COLS,ch=height/BLUR_ROWS;let path='';for(let y=0;y<BLUR_ROWS;y++){for(let x=0;x<BLUR_COLS;){if(!mask[y*BLUR_COLS+x]){x++;continue;}const start=x;while(x<BLUR_COLS&&mask[y*BLUR_COLS+x])x++;path+='M'+(start*cw).toFixed(2)+' '+(y*ch).toFixed(2)+'h'+((x-start)*cw+.1).toFixed(2)+'v'+(ch+.1).toFixed(2)+'h-'+((x-start)*cw+.1).toFixed(2)+'Z';}}return path;}
export function markNoiseRange(mask:boolean[],from:number,to:number,radius=2){const a=Math.max(0,Math.floor(Math.min(from,to))-radius),b=Math.min(mask.length-1,Math.ceil(Math.max(from,to))+radius);for(let i=a;i<=b;i++)mask[i]=true;return mask;}
export function meterPeak(db:number){return Number.isFinite(db)?Math.min(1,Math.max(0,10**(db/20))):0;}
export function binPeaks(samples:number[],bins=68){return Array.from({length:bins},(_,i)=>{let peak=0;for(let j=Math.floor(i*samples.length/bins);j<Math.min(samples.length,Math.ceil((i+1)*samples.length/bins));j++)peak=Math.max(peak,samples[j]);return peak;});}
