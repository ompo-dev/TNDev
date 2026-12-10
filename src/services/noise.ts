import {File,Paths} from 'expo-file-system';
import {noiseWav} from '@/domains/mediaMask';
export function createNoise(){const f=new File(Paths.cache,'tndev-white-noise.wav');if(!f.exists){f.create();f.write(noiseWav());}return {uri:f.uri,dispose:()=>{}};}
