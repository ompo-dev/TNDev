import type {ScramblePoint} from './notes';
export const MEDIA_GRID=3;
export const MEDIA_PARTS=MEDIA_GRID*MEDIA_GRID;
export const MEDIA_PIECE=20;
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
