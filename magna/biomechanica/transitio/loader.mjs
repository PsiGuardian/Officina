export async function loadCorpus(base=new URL('./',import.meta.url),read=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Corpus : '+r.status);return r.json();}){
 const catalog=await read(new URL('catalog.json',base)),clips=[];
 for(const p of catalog.packs){
  const pack=await read(new URL(p.id+'.json',base));
  const compressed=Uint8Array.from(atob(pack.data),c=>c.charCodeAt(0));
  const raw=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const group=JSON.parse(raw);if(group.length!==p.count)throw Error('Pack incomplet : '+p.id);clips.push(...group);
 }
 if(clips.length!==catalog.clips.length)throw Error('Catalogue incohérent');return {catalog,clips};
}
