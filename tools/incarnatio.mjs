// Exécute les scénarios contre le dépôt Origins réellement relié.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
if(!process.env.OFFICINA_ORIGINS)throw Error('Définir OFFICINA_ORIGINS')
const origins=resolve(process.env.OFFICINA_ORIGINS)
const lab=fileURLToPath(new URL('../',import.meta.url))
for(const [cwd,files] of [[origins,['operatio','dexteritas','naturalitas','contactus-motion','corpus','autonomia','incarnatio','registrum','utilitas']],[lab,['operatio','dexteritas','naturalitas','contactus-motion','corpus','autonomia','incarnatio','registrum','utilitas','play','officina']]]){
 const run=spawnSync(process.execPath,['--test',...files.map(id=>'tests/'+id+'.test.mjs')],{cwd,env:{...process.env,OFFICINA_ORIGINS:origins},stdio:'inherit'})
 if(run.status!==0)process.exitCode=1
}
