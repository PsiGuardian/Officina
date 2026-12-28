// Named cross-repository suites. Keep process isolation for hooks and world tests.
import {spawnSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {accessSync} from 'node:fs';
import assert from 'node:assert/strict';

const groups={
 football:{
  origins:['academia','articulatio','gestus','gressus','liber-pedis','pediludium','societas','football-articulatio','football-dynamics.test.js','football-integration.test.js'],
  officina:['articulatio','football-articulatio','gestus','liber-pedis','iteration']
 },
 vetements:{origins:['garment','corpus'],officina:['articulatio','anatomia']},
 marche:{origins:['gressus','articulatio','corpus'],officina:['anatomia','incessus']},
 faune:{origins:['elimination','ethologia','generatio','habitaculum','ii','motus','usus','vita'].map(id=>'fauna-'+id)},
 performances:{origins:['metria']}
};
export function suites(selection){
 const names=selection.length?selection:['football'];
 const tests={origins:new Set(),officina:new Set()};
 for(const name of names){
  assert.ok(Object.hasOwn(groups,name),'Groupe inconnu '+name+' · '+Object.keys(groups).join(', '));
  for(const [repo,ids] of Object.entries(groups[name])){
   for(const id of ids)tests[repo].add('tests/'+(id.endsWith('.js')?id:id+'.test.mjs'));
  }
 }
 return tests;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [path,...names]=process.argv.slice(2);
 const origins=resolve(path||process.env.OFFICINA_ORIGINS||'../arkhe-origins');
 const officina=fileURLToPath(new URL('../',import.meta.url));
 const tests=suites(names);
 const entries=[[origins,tests.origins],[officina,tests.officina]];
 for(const [cwd,files] of entries)for(const file of files)accessSync(join(cwd,file));
 for(const [cwd,files] of entries){
  if(!files.size)continue;
  console.log(cwd,files.size,'fichiers de tests');
  const result=spawnSync(process.execPath,['--test',...files],{
   cwd,stdio:'inherit',env:{...process.env,GESTUS_ORIGINS:origins,ANATOMIA_ORIGINS:origins}
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exitCode=1;
 }
}
