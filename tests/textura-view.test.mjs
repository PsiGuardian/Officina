// Execute the actual viewer script against a minimal DOM/canvas test double.
// Browser rendering is deliberately not claimed by this test.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../tools/textura-view.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function setup(){
 const noop=()=>{},ctx={clearRect:noop,fillRect:noop,fillText:noop,beginPath:noop,arc:noop,fill:noop};
 const canvas={width:420,height:620,getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:420,height:620})};
 function element(){return {value:'',textContent:'',disabled:false,children:[],handlers:{},files:[],append(x){this.children.push(x)},replaceChildren(...args){this.children=args;this.value=args[0]?.value??''},addEventListener(k,f){this.handlers[k]=f}}}
 const ids=Object.fromEntries(['file','sex','clip','phase','slot','status','totals','source-note','regions','face','detail','contacts','front','side'].map(k=>[k,element()]));
 for(const id of ['front','side'])Object.assign(ids[id],canvas);
 ids.slot.value='lower';
 const document={getElementById:id=>ids[id],createElement:()=>element()};
 runInNewContext(source,{document,console});
 const change=(id,value)=>{ids[id].value=String(value);return ids[id].handlers.change()};
 const load=async(value)=>{ids.file.files=[{size:JSON.stringify(value).length,text:async()=>JSON.stringify(value)}];await ids.file.handlers.change()};
 return {ids,change,load};
}
const row=(sex,phase,has)=>({sex,clip:'A_TPose',phase,slots:{lower:{segments:has?1:0,areas:0,affectedFaces:has?1:0,contacts:has?[[0,'lower',1,1]]:[],faceCounts:has?[[0,1]]:[]},top:{segments:0,areas:0,affectedFaces:0,contacts:[],faceCounts:[]},shoes:{segments:0,areas:0,affectedFaces:0,contacts:[],faceCounts:[]}},medialSourceCrossings:{segments:has?1:0,contacts:has?[[0,'lower',1,1]]:[]}});
const map={lower:[[-.02,.85,0,'entrejambe'],[.02,.85,0,'entrejambe']],top:[],shoes:[]};
const fixture={rows:[row('female',0,true),row('female',.5,false),row('male',0,false)],restFaceMap:{female:map,male:map}};
test('TEXTURA : import, filtre, inspection des contacts et phases sans intersection',async()=>{
 const {ids,change,load}=setup();await load(fixture);
 assert.equal(ids.status.textContent,'3 poses chargées');assert.equal(ids.totals.textContent,'1 faces · 1 paires');
 assert.match(ids.detail.textContent,/Face #0/);assert.equal(ids.contacts.children.length,1);
 change('slot','source');assert.equal(ids.totals.textContent,'2 faces · 1 paires');change('face',1);assert.equal(ids.contacts.children[0].children[1].textContent,0);
 change('phase',.5);assert.equal(ids.totals.textContent,'0 faces · 0 paires');assert.equal(ids.contacts.children.length,0);
 change('sex','male');assert.equal(ids.totals.textContent,'0 faces · 0 paires');
 await load({rows:[]});assert.match(ids.status.textContent,/Rapport cartographique attendu/);assert.equal(ids.slot.disabled,true);
});
if(process.env.TEXTURA_REPORT)test('TEXTURA : rapport réel des avatars',async()=>{
 const {ids,change,load}=setup(),r=JSON.parse(readFileSync(process.env.TEXTURA_REPORT,'utf8'));await load(r);
 assert.equal(ids.status.textContent,r.rows.length+' poses chargées');
 change('clip','A_TPose');assert.equal(ids.totals.textContent,'120 faces · 252 paires');
 change('slot','source');assert.match(ids.totals.textContent,/107 paires/);
 change('sex','male');change('clip','A_TPose');assert.match(ids.totals.textContent,/82 paires/);
});
