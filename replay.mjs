import {readFile,stat} from 'node:fs/promises';
import {readBundle,MAX_SCENE} from './lib/actus.mjs';
import {snapshot,pose} from './lib/poses.mjs';
import {makeRunner,makeSchedule} from './lib/scenarios.mjs';

async function main(){
  const file=process.argv[2];
  if(!file)throw Error('Usage : node replay.mjs scene.actus.json');
  if((await stat(file)).size>MAX_SCENE*1.5)throw Error('Scène trop volumineuse.');
  const {doc}=await readBundle(JSON.parse(await readFile(file,'utf8')),s=>new Uint8Array(Buffer.from(s,'base64')));
  if(!doc.scenarios.length)throw Error('Le recueil ne contient aucun scénario.');
  const state=snapshot(doc.objects);
  const results=[];
  for(const scenario of doc.scenarios){
    try{
      const runner=await makeRunner(scenario,state,{pose,gravity:scenario.gravity});
      const calendar=await makeSchedule(runner.count);
      const samples=[];
      for(let index=0;index<runner.count;index++){
        const [event]=calendar.takeDue(index,1);
        const item=runner.frame(Number(event.id));
        samples.push({ok:item.ok,...item.report});
      }
      results.push({id:scenario.id,mode:scenario.mode,ok:samples.every(r=>r.ok),samples});
    }catch(e){results.push({id:scenario.id,mode:scenario.mode,ok:false,error:e.message});}
  }
  console.log(JSON.stringify({schema:'officina-report/1',results},null,2));
  if(results.some(s=>!s.ok))process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
