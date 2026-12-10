import {noiseWav} from '@/domains/mediaMask';
export function createNoise(){const uri=URL.createObjectURL(new Blob([noiseWav().buffer as ArrayBuffer],{type:'audio/wav'}));return {uri,dispose:()=>URL.revokeObjectURL(uri)};}
