import {checkInteractions} from './interactions.mjs';
export const MAX_ASSET = 48 * 1024 ** 2;
export const MAX_SCENE = 72 * 1024 ** 2;
export const TYPES = ['grasp','edge','seat','lie','support','hinge','slide','foot','hand','pedal','driver','belt','attachment','opening'];
export const MODES = ['overlap','clearance','impact','anchor','motion','support'];

const reject = message => { throw new Error(message); };
const vector = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) <= 10000);
const idOK = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,60}$/.test(id);
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const seq = (v, max) => Array.isArray(v) && v.length <= max;

export function readGLB(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 20 || bytes.length > MAX_ASSET) reject('Taille GLB invalide (48 Mio maximum).');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2 || view.getUint32(8,true)!==bytes.length) reject('En-tête GLB 2.0 invalide.');
  let document;
  let binLength = 0;
  let offset = 12;
  for (let chunk = 0; offset < bytes.length; chunk++) {
    if (chunk > 1 || offset+8 > bytes.length) reject('Structure de blocs GLB invalide.');
    const length = view.getUint32(offset,true);
    const type = view.getUint32(offset+4,true);
    if (length % 4 || offset+8+length > bytes.length || type !== (chunk === 0 ? 0x4e4f534a : 0x004e4942)) reject('Bloc GLB invalide.');
    if (chunk === 0) document = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(offset+8,offset+8+length)));
    else binLength = length;
    offset += 8 + length;
  }
  if (document?.asset?.version !== '2.0') reject('Version glTF non prise en charge.');
  // The self-contained importer has no network dependencies.
  const buffers = document.buffers ?? [];
  const images = document.images ?? [];
  if (!seq(buffers,1) || !seq(images,2048) || [...buffers,...images].some(x => !x || 'uri' in x)) reject('Le GLB doit contenir ses buffers et textures.');
  if (buffers.some(b => !Number.isInteger(b.byteLength) || b.byteLength < 0 || b.byteLength > binLength || binLength-b.byteLength > 3)) reject('Taille du buffer binaire incohérente.');
  for (const list of ['nodes','meshes','accessors','bufferViews','animations','skins']) {
    if (!seq(document[list] ?? [], 10000)) reject('Budget glTF dépassé : '+list);
  }
  const views = document.bufferViews ?? [];
  for (const v of views) {
    if (!v || v.buffer!==0 || !Number.isInteger(v.byteLength) || v.byteLength<=0 ||
        !Number.isInteger(v.byteOffset??0) || (v.byteOffset??0)<0 ||
        (v.byteOffset??0)+v.byteLength>(buffers[0]?.byteLength??0)) reject('Vue binaire hors limites.');
  }
  for(const image of images){
    if(!Number.isInteger(image.bufferView)||!views[image.bufferView] ||
       !['image/png','image/jpeg','image/webp','image/ktx2','image/avif'].includes(image.mimeType)) reject('Image GLB invalide.');
  }
  for(const a of document.accessors??[]){
    const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
    const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
    const width=widths[a?.componentType],count=components[a?.type];
    if(!width||!count||!Number.isInteger(a.count)||a.count<1||a.count*count*width>MAX_ASSET) reject('Accesseur GLB invalide ou trop volumineux.');
    if(a.bufferView!==undefined){
      const v=views[a.bufferView],offset=a.byteOffset??0,stride=v?.byteStride??width*count;
      if(!v||!Number.isInteger(offset)||offset<0||!Number.isInteger(stride)||stride<width*count||
         offset+stride*(a.count-1)+width*count>v.byteLength) reject('Accesseur hors du buffer.');
    }
  }
  // Reject graph cycles before passing an imported document to the renderer.
  const nodes=document.nodes??[],state=new Uint8Array(nodes.length);
  for(let root=0;root<nodes.length;root++){
    if(state[root]===2)continue;
    const pending=[[root,false]];
    while(pending.length){
      const [index,done]=pending.pop();
      if(done){state[index]=2;continue;}
      if(state[index]===2)continue;
      if(state[index]===1)reject('Cycle dans la hiérarchie GLB.');
      const node=nodes[index];
      if(!node||!seq(node.children??[],nodes.length))reject('Nœud GLB invalide.');
      state[index]=1;pending.push([index,true]);
      for(const child of node.children??[]){
        if(!Number.isInteger(child)||!nodes[child])reject('Référence de nœud invalide.');
        pending.push([child,false]);
      }
    }
  }
  return document;
}

export async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), n=>n.toString(16).padStart(2,'0')).join('');
}

export function validateActus(doc) {
  if (doc?.schema !== 'actus/1' || !seq(doc.assets,24) || !seq(doc.objects,40) || !seq(doc.scenarios,80)) reject('Contrat ACTUS invalide.');
  const assets = new Set(), objects = new Map(), scenarioIDs = new Set();
  for (const a of doc.assets) {
    if (!a || !idOK(a.id) || assets.has(a.id) || typeof a.name!=='string' || a.name.length>240 ||
        !/^[a-f0-9]{64}$/.test(a.sha256) || !Number.isInteger(a.bytes) || !number(a.bytes,20,MAX_ASSET)) reject('Ressource ACTUS invalide.');
    assets.add(a.id);
  }
  if (doc.assets.reduce((n,a)=>n+a.bytes,0)>MAX_SCENE) reject('Budget de scène dépassé (72 Mio).');
  for (const o of doc.objects) {
    if (!o || !idOK(o.id) || objects.has(o.id) || typeof o.name!=='string' || o.name.length>240 ||
        !(assets.has(o.asset) || o.asset === null && ['box','sphere'].includes(o.primitive)) ||
        !vector(o.position) || !vector(o.rotation) || !number(o.scale,.001,1000) ||
        !number(o.massKg,.001,100000) || !number(o.friction,0,10) ||
        !['none','box','sphere'].includes(o.collider) || !vector(o.size) || o.size.some(x=>x<=0) ||
        !vector(o.center) || !seq(o.anchors,32)) reject('Objet ACTUS invalide.');
    if(o.operation!=null){
      const {role,capacityL,waterL,radius,scoopG}=o.operation
      if(!['receiver','source','bucket','shovel'].includes(role)||!number(capacityL,.1,100)||!number(waterL,0,capacityL)||
        !number(radius,.025,1)||!Number.isInteger(scoopG)||!number(scoopG,10,5000)||
        role==='shovel'&&(waterL!==0||scoopG>capacityL*2500))reject('Zone OPERATIO invalide.')
    }
    for (const a of o.anchors) {
      if (!a || !TYPES.includes(a.kind) || (a.yaw!==undefined&&!number(a.yaw,-180,180)) || (a.roll!==undefined&&!number(a.roll,-75,75)) ||
          (a.curl!==undefined&&(!Array.isArray(a.curl)||a.curl.length!==5||!a.curl.every(n=>number(n,0,1)))) ||
          !vector(a.position)) reject('Repère ACTUS invalide.');
    }
    objects.set(o.id,o);
  }
  checkInteractions(doc.objects);
  for (const s of doc.scenarios) {
    if (!s || !idOK(s.id) || scenarioIDs.has(s.id) || !MODES.includes(s.mode) || !objects.has(s.a) ||
        (s.mode!=='support' && (!objects.has(s.b) || s.a===s.b)) ||
        !number(s.gravity,0,50) || !number(s.reach,0,100) || !vector(s.delta) || !number(s.angle,-360,360) ||
        !Number.isInteger(s.steps) || !number(s.steps,1,60) ||
        ![s.anchorA,s.anchorB].every(i=>Number.isInteger(i)&&i>=0&&i<32)) reject('Scénario ACTUS invalide.');
    scenarioIDs.add(s.id);
  }
  return doc;
}

export async function readBundle(bundle, decode) {
  const doc = validateActus(bundle);
  const bytesById = new Map();
  for (const asset of doc.assets) {
    if (typeof asset.glb !== 'string' || asset.glb.length !== 4*Math.ceil(asset.bytes/3) ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(asset.glb)) reject('Encodage GLB invalide : '+asset.name);
    const bytes = decode(asset.glb);
    if (bytes.length!==asset.bytes || await digest(bytes)!==asset.sha256) reject('Empreinte GLB incorrecte : '+asset.name);
    readGLB(bytes);
    bytesById.set(asset.id,bytes);
  }
  return {doc,bytesById};
}
