import type {ScramblePoint} from './notes';
export const MEDIA_GRID=3;
export const MEDIA_PARTS=MEDIA_GRID*MEDIA_GRID;
export const MEDIA_PIECE=20;
export const DUST_COLUMNS=24;
export const DUST_ROWS=17;
export const DUST_AUDIO_COLUMNS=34;
export const DUST_AUDIO_ROWS=3;
export const DUST_MAX_PARTS=DUST_COLUMNS*DUST_ROWS;
export type DustRect={x:number;y:number;width:number;height:number;fullWidth:number;fullHeight:number};
export function dustRect(kind:'image'|'video'|'audio'|'document',width:number,index:number):DustRect{
 const fullWidth=Math.max(1,width),fullHeight=kind==='audio'?46:kind==='document'?64:fullWidth/1.45;
 if(kind==='audio'){
  const pitch=Math.max(1,fullWidth-94)/DUST_AUDIO_COLUMNS,h=19/DUST_AUDIO_ROWS;
  return {x:55+(index%DUST_AUDIO_COLUMNS)*pitch,y:13.5+Math.floor(index/DUST_AUDIO_COLUMNS)*h,width:Math.max(1,pitch-3),height:h,fullWidth,fullHeight};
 }
 const columns=DUST_COLUMNS,rows=DUST_ROWS;
 const w=fullWidth/columns,h=fullHeight/rows;
 return {x:(index%columns)*w,y:Math.floor(index/columns)*h,width:w,height:h,fullWidth,fullHeight};
}
export function dustCount(kind:'image'|'video'|'audio'|'document'){
 return kind==='audio'?DUST_AUDIO_COLUMNS*DUST_AUDIO_ROWS:DUST_MAX_PARTS;
}
export function dustHeight(kind:'image'|'video'|'audio'|'document',width:number){return dustRect(kind,width,0).fullHeight;}
export function dustScale(scattered:boolean){return scattered?.42:1;}
export function fragmentOffset(index:number){
 return {x:(index%MEDIA_GRID)*MEDIA_PIECE,y:Math.floor(index/MEDIA_GRID)*MEDIA_PIECE};
}
export function mediaOrigin(index:number,width:number,height:number,top:number){
 const pitch=MEDIA_GRID*MEDIA_PIECE+8,columns=Math.max(1,Math.floor(width/pitch));
 return {x:Math.min((index%columns)*pitch,Math.max(0,width-MEDIA_GRID*MEDIA_PIECE)),y:Math.min(top+Math.floor(index/columns)*pitch,Math.max(0,height-MEDIA_GRID*MEDIA_PIECE))};
}
export function fragmentPoint(layout:ScramblePoint[][]|undefined,legacy:ScramblePoint[]|undefined,asset:number,piece:number):ScramblePoint{
 const saved=layout?.[asset]?.[piece];if(saved)return saved;
 const p=legacy?.[asset]??{x:.5,y:.5,angle:0},o=fragmentOffset(piece);
 return {x:Math.max(0,Math.min(1,p.x+(o.x-20)/300)),y:Math.max(0,Math.min(1,p.y+(o.y-20)/400)),angle:p.angle};
}
