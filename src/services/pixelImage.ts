import {File} from 'expo-file-system';
import {decodePixelGrid,gridUri} from '@/domains/pixelCodec';
export {gridUri};
import {resolveMediaUri} from './media';
import type {PixelGrid} from '@/domains/pixelBrush';
import type {Attachment} from '@/domains/notes';
export async function loadPixelGrid(item:Attachment):Promise<PixelGrid>{
 const file=new File(resolveMediaUri(item.uri));
 if(!file.exists||file.size>24*1024*1024)throw Error('Image preview exceeds decoding limit');
 const bytes=await file.bytes();return decodePixelGrid(bytes);
}
