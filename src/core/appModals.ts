export type AppModalAnchor={x:number;y:number;width:number;height:number};
export const APP_MODAL_LABELS={'settings.root':'Settings','settings.privacy':'Privacy & security','settings.storage':'Storage'} as const;
export type AppModalId=keyof typeof APP_MODAL_LABELS;
export type AppModal={id:AppModalId};
