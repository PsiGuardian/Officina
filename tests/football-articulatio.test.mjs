import test from 'node:test';
import assert from 'node:assert/strict';
import {footballReplay,checkReplay,passes} from '../tools/football-replay.mjs';

const root=process.env.GESTUS_ORIGINS;
test('ARTICULATIO · appui, chaussure déformée et phase de course',{skip:!root},async()=>{
 const {replay,src,nativeSport}=await footballReplay(root);
 const modules={...await src('football-boots'),...await src('football-presentation')};
 const full=replay(modules,{board:process.env.GESTUS_SVG});
 checkReplay(full);
 const quick=replay(modules,{quick:true});
 const ids=new Set(quick.rows.map(r=>r.id));
 assert.deepEqual(quick.rows,full.rows.filter(r=>ids.has(r.id)));
 const residual=full.rows.filter(r=>!passes(r)).map(r=>r.id);
 // A repaired case may disappear. A new refusal must never replace it.
 const known=['female/Sprint_Loop/9/outside/1','male/Sprint_Loop/0/outside/-1'];
 assert.deepEqual(residual.filter(id=>!known.includes(id)),[]);
 if(nativeSport)assert.deepEqual(residual,[],'ANATOMIA · aucune régression des contacts natifs');
 console.log(full.shots,residual);
});
