import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runBench} from '../lib/kart-bench.mjs';

test('VELOCITAS · refus avant création et interruption sur erreur du port',()=>{
  const spec={radius:.14};
  const api={profiles:{rental:spec}};
  for(const bad of [{profile:'__proto__'},{profile:'constructor'},{profile:'manual'},
    {pressure:NaN},{wet:-1},{mass:Infinity}]){
    assert.throws(()=>runBench(api,bad),RangeError);
  }
  let steps=0;
  api.createKart=(p,{mass})=>{
    assert.equal(p,spec);
    assert.equal(mass,75);
    return {spin:[0,0,0]};
  };
  api.stepKart=(k,cmd,road,dt)=>{
    assert.equal(k.pressure,.78);
    assert.equal(cmd.throttle,1);
    assert.equal(road.surface,'asphalt');
    assert.equal(dt,1/120);
    steps++;
    k.fault='refus';
  };
  assert.throws(()=>runBench(api),/refus/);
  assert.equal(steps,1);
});

// Pass KART_ORIGINS explicitly; ordinary OFFICINA tests never import an
// unrelated repository or substitute an approximation for the drive port.
test('VELOCITAS · cinq profils Origins sur asphalte sec et mouillé',
  {skip:!process.env.KART_ORIGINS&&'Définir KART_ORIGINS à la racine du jeu'},async()=>{
  const api=await import(pathToFileURL(resolve(process.env.KART_ORIGINS,'src/karting/drive.js')));
  for(const profile of ['rental','electric','junior','race','offroad']){
    const dry=runBench(api,{profile}),wet=runBench(api,{profile,wet:1});
    for(const report of [dry,wet]){
      assert.equal(report.profile,profile);
      assert.equal(report.totalKg,api.profiles[profile].mass+75);
      assert.ok(report.zeroTo30S>0&&report.zeroTo30S<20);
      assert.ok(report.peak20sKmh>40&&report.distance20sM>0&&report.drive20sWh>0);
      assert.ok(report.brake40m>0&&report.brake40s>0);
      assert.ok(report.turnRadiusM>0&&report.peakLateralG>0);
      assert.ok(report.minRearN>=0&&report.maxRearN>report.minRearN);
      assert.ok(report.tire20sWearPct>0&&report.brakeWearPct>=0);
      assert.ok(report.damageAfter8MpsPct>0&&report.damageRepairedPct===0);
    }
    assert.ok(wet.brake40m>dry.brake40m);
    if(profile==='rental')assert.deepEqual(runBench(api,{profile}),dry);
  }
});
