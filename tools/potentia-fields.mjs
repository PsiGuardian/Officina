import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const root=resolve(process.argv[2]??'../arkhe-origins');
const load=id=>import(pathToFileURL(resolve(root,'src',id+'.js')));
const {createWorld,step}=await load('world');
const {forecastScene}=await load('potentia-view');
const {potentialSnapshot}=await load('potentia');
const w=createWorld({population:2400,civ:'medieval',seed:427,animals:0,regional:false,habitableHomes:false});
const observer={x:1800,z:1000},visibility=new Set();
for(let i=0;i<3;i++)step(w,.5,null,{observer,visibility});
const scene=forecastScene(w,30,120);
// Separate controlled fork, clearly labelled in the viewer. No changes to w.
const walker=(id,x,z,way)=>({id,name:id,species:'human',age:30,health:100,x,z,
 action:{id:'explorer',target:'place',stage:'move',way:way.map(([x,z])=>({x,z}))}});
const fixture=forecastScene({elapsed:0,agents:[
 walker('Ari 2',0,0,[[10,0],[24,-10],[38,0],[49,0]]),
 walker('Aya 1',10,10,[[10,0],[24,10],[38,0],[49,0]])
]},30);
const data={fixture,...scene,population:w.agents.length,observer,stats:potentialSnapshot(w)};
console.log(data.routes,data.edges,data.rows.length,data.rows.filter(r=>r.encounter).length,data.rows.filter(r=>r.branches.length>1).length);
writeFileSync(process.argv[3]??'fields.json',JSON.stringify(data));
