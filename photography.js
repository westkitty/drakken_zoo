// Local-only contact prints. Original full-size PNG is downloaded, not stored.
export const PHOTO_LIMIT=120000;
export const PHOTO_SLOTS=['avenue','001','003','009','012','015','019','022','026','038','039','032','045'];
export function photoSlot(site,grounded){return grounded&&site&&PHOTO_SLOTS.includes(site.id)&&site.id!=='avenue'?site.id:'avenue';}
export function validPrint(v){
 return v&&typeof v.image==='string'&&v.image.length<=PHOTO_LIMIT&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v.image)&&typeof v.date==='string'&&Number.isFinite(Date.parse(v.date))&&['day','night'].includes(v.lighting);
}
export function sanitizePhotos(raw){
 const next={};
 for(const id of PHOTO_SLOTS){const v=raw?.[id];if(validPrint(v))next[id]={image:v.image,date:new Date(v.date).toISOString(),lighting:v.lighting};}
 return next;
}
export function recordPrint(photos,id,record){
 if(!PHOTO_SLOTS.includes(id)||!validPrint(record))return null;
 return sanitizePhotos({...photos,[id]:record});
}
