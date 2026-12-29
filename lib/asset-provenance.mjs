import {resolve,sep} from 'node:path';
import {realpath,stat,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MAX_ASSET,readGLB} from './actus.mjs';
const sha=/^[a-f0-9]{64}$/;
// The game catalogue and the distribution manifest must agree before a route
// exists. Verification is against the same bytes actually served, not a path
// or a prior timestamp. No external URL, symbolic-link escape, or modified file.
export function gameAssetDescriptor(catalog,distribution,id){
 const models=catalog?.models??[],entries=distribution?.models??[];
 const matching=models.filter(m=>m.id===id),rows=entries.filter(m=>m.id===id);
 if(matching.length!==1||rows.length!==1)throw Error('Ressource ou manifeste absent/ambigu : '+id);
 const m=matching[0],r=rows[0];
 if(typeof m.file!=='string'||!/^assets\/models\/[a-zA-Z0-9_./ -]+\.glb$/.test(m.file)||m.file.split('/').includes('..')||
  r.path!==m.file||!sha.test(m.sha256)||m.sha256!==r.sha256||!Number.isSafeInteger(r.bytes)||r.bytes<20||r.bytes>MAX_ASSET)throw Error('Identité GLB catalogue/manifeste incompatible : '+id);
 return {id,file:m.file,sha256:m.sha256,bytes:r.bytes,role:m.role??null,name:m.name??id};
}
export async function verifiedAsset(base,descriptor){
 const file=await realpath(resolve(base,descriptor.file));
 if(!file.startsWith(base+sep))throw Error('GLB hors du dépôt autorisé');
 const st=await stat(file);if(!st.isFile()||st.size!==descriptor.bytes)throw Error('Taille GLB incompatible : '+descriptor.id);
 const bytes=await readFile(file);
 if(bytes.length!==descriptor.bytes||createHash('sha256').update(bytes).digest('hex')!==descriptor.sha256)throw Error('SHA-256 GLB incompatible : '+descriptor.id);
 readGLB(new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength));
 return bytes;
}
