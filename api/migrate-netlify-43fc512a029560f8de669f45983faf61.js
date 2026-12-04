import { get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const hash=(value)=>createHash('sha256').update(value).digest('hex');
async function handler(request){
  const room='malf-2026-alfo-mary';
  const roomPath=`malf/rooms/${hash(room)}/albums.json`;
  try{
    const existing=await get(roomPath,{access:'private'});
    if(existing) return json({error:'L’archivio MALF Vercel contiene già dati; migrazione bloccata per proteggere i ricordi.'},409);
    const source=await fetch(`https://malf-album.netlify.app/api/album?room=${encodeURIComponent(room)}`,{headers:{'accept':'application/json'},cache:'no-store'});
    if(!source.ok) return json({error:'Archivio storico Netlify non raggiungibile',sourceStatus:source.status},502);
    const sourcePayload=await source.json();
    if(!Array.isArray(sourcePayload.albums)) return json({error:'Formato archivio storico non valido'},502);
    const albums=sourcePayload.albums;
    const photos=[];
    const visit=(value)=>{
      if(!value||typeof value!=='object') return;
      if(Array.isArray(value)){for(const item of value) visit(item);return;}
      if(typeof value.data==='string'&&value.data.startsWith('data:image/')) photos.push(value);
      for(const [key,child] of Object.entries(value)) if(key!=='data') visit(child);
    };
    visit(albums);
    await Promise.all(photos.map(async(photo)=>{
      if(!photo.id) throw new Error('Foto storica senza ID');
      const match=/^data:([^;,]+);base64,([\s\S]+)$/.exec(photo.data);
      if(!match) throw new Error('Formato immagine storico non valido');
      const mime=match[1];
      const bytes=Buffer.from(match[2],'base64');
      const pathname=`malf/photos/${hash(`${room}:${photo.id}`)}.jpg`;
      await put(pathname,bytes,{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:mime});
      photo.data=`/api/photo?room=${encodeURIComponent(room)}&id=${encodeURIComponent(photo.id)}`;
    }));
    const updatedAt=Date.now();
    await put(roomPath,JSON.stringify({albums,updatedAt}),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
    await put(`malf/rooms/${hash(room)}/meta.json`,JSON.stringify({updatedAt}),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json'});
    return json({migrated:true,albums:albums.length,photos:photos.length,sourceUpdatedAt:Number(sourcePayload.updatedAt)||0,updatedAt,storage:'private Vercel Blob'});
  }catch(error){
    console.error('MALF one-time archive migration failed',error);
    return json({error:'Migrazione non completata; archivio storico Netlify lasciato intatto.',detail:String(error?.message||error)},500);
  }
}
export const GET=handler;
