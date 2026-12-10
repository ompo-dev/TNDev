import type {Attachment,Note} from '@/domains/notes';
import type {VaultMediaRef} from '@/domains/vaultMedia';
import type {openVault} from './vault';
type Session=Awaited<ReturnType<typeof openVault>>;
export type RevealedMedia={attachments:Attachment[];refs:VaultMediaRef[];dispose:()=>void};
export async function sealNoteContent(_session:Session,_note:Note,_existing:VaultMediaRef[]=[]):Promise<{sealed:string;sourceUris:string[];refs:VaultMediaRef[]}>{throw Error('Protected media requires a native TNDev build');}
export async function openNoteContent(_session:Session,_sealed:string,_noteId:string,_isCurrent:()=>boolean):Promise<{text:string;title?:string;media:RevealedMedia}>{throw Error('Protected media requires a native TNDev build');}
export function journalVaultCleanup(_noteId:string,_sourceUris:string[]){}
export async function finishVaultCleanup(_notes:Note[]){return true;}
export function purgeRevealedMedia(){}
