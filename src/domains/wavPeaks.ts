export function wavPeaks(bytes:Uint8Array,bins=68):number[]{
 if(bytes.length<44)return [];const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=(p:number)=>String.fromCharCode(...bytes.subarray(p,p+4));if(tag(0)!=='RIFF'||tag(8)!=='WAVE')return [];
 let format=0,channels=0,bits=0,align=0,start=0,length=0;
 for(let at=12;at+8<=bytes.length;){const size=v.getUint32(at+4,true),p=at+8;if(size>bytes.length-p)return [];if(tag(at)==='fmt '&&size>=16){format=v.getUint16(p,true);channels=v.getUint16(p+2,true);align=v.getUint16(p+12,true);bits=v.getUint16(p+14,true);}if(tag(at)==='data'){start=p;length=size;}at=p+size+(size%2);}
 if(!start||!channels||channels>32||!align||!(format===1&&[8,16,24,32].includes(bits)||format===3&&bits===32)||align<channels*bits/8)return [];
 const frames=Math.floor(length/align),peaks=Array(bins).fill(0) as number[];if(!frames)return [];
 for(let i=0;i<frames;i++){const bin=Math.min(bins-1,Math.floor(i*bins/frames));for(let c=0;c<channels;c++){const p=start+i*align+c*bits/8;let sample=0;if(format===3)sample=v.getFloat32(p,true);else if(bits===8)sample=(v.getUint8(p)-128)/128;else if(bits===16)sample=v.getInt16(p,true)/32768;else if(bits===24){const n=v.getUint8(p)|(v.getUint8(p+1)<<8)|(v.getUint8(p+2)<<16);sample=(n<<8>>8)/8388608;}else sample=v.getInt32(p,true)/2147483648;if(Number.isFinite(sample))peaks[bin]=Math.max(peaks[bin],Math.min(1,Math.abs(sample)));}}
 return peaks;
}
