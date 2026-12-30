// VELOCITAS · deterministic, bounded experiments. The verified Origins module
// owns every physical step. Bench samples never modify a car on the track.
const hz=120, dt=1/hz;
function bounded(name,value,low,high){
  if(!Number.isFinite(value)||value<low||value>high)throw RangeError('Banc · '+name+' hors plage');
  return value;
}
export function runBench({createKart,profiles,stepKart,impactKart,serviceKart},
  {profile='rental',wet=0,pressure=.78,mass=75,tires='slick'}={}){
  if(typeof profile!=='string'||!Object.hasOwn(profiles,profile))throw RangeError('Banc · profil inconnu');
  const spec=profiles[profile];
  bounded('pluie',wet,0,1);
  bounded('pression',pressure,.55,1.3);
  bounded('masse',mass,25,200);
  const road={surface:'asphalt',wet,rubber:0,slope:0};
  const fresh=(speed=0)=>{
    const kart=createKart(spec,{mass},tires);
    kart.pressure=kart.hotPressure=pressure;
    kart.speed=speed;
    kart.spin.fill(speed/spec.radius);
    return kart;
  };
  let steps=0;
  function step(k,cmd){
    stepKart(k,cmd,road,dt);
    if(k.fault)throw Error('Banc interrompu · '+k.fault);
    steps++;
  }
  // Standing start. Peak is bounded by the observation window, never
  // presented as an asymptotic or manufacturer-certified top speed.
  const sprint=fresh(),full={throttle:1};
  let peak=0,to30=null;
  for(let i=1;i<=20*hz;i++){
    step(sprint,full);
    peak=Math.max(peak,sprint.speed);
    if(to30===null&&sprint.speed*3.6>=30)to30=i*dt;
  }
  // Separate cold stop with rolling wheels and full service brake.
  const brake=fresh(40/3.6),stop={brake:1};
  let stopped=null,locked=0;
  for(let i=1;i<=15*hz;i++){
    step(brake,stop);
    if(brake.locked)locked++;
    if(Math.hypot(brake.speed,brake.lateral)<=.05){stopped=i*dt;break;}
  }
  // Fixed 25% steering. Maintain approximately 18 km/h by throttle
  // feedback only. Average over the final two seconds after the transient.
  const turn=fresh(5),corner={steer:.25};
  let minRear=Infinity,maxRear=0,peakG=0,twist=0,distance=0,heading=0;
  for(let i=1;i<=5*hz;i++){
    corner.throttle=Math.max(0,Math.min(1,.17+.5*(5-turn.speed)));
    const prev=turn.yaw;
    step(turn,corner);
    minRear=Math.min(minRear,turn.load[2],turn.load[3]);
    maxRear=Math.max(maxRear,turn.load[2],turn.load[3]);
    peakG=Math.max(peakG,Math.abs(turn.ay)/9.81);
    twist=Math.max(twist,Math.abs(turn.flex));
    if(i>3*hz){
      distance+=Math.hypot(turn.speed,turn.lateral)*dt;
      heading+=turn.yaw-prev;
    }
  }
  const shop=fresh();
  impactKart(shop,8);
  const damage=shop.damage;
  if(!serviceKart(shop,'chassis')||shop.damage!==0)throw Error('Banc · échec de réparation à l’arrêt');
  const report={
    profile,wet,tires,pressureBar:pressure,pilotKg:mass,totalKg:sprint.mass,
    zeroTo30S:to30,peak20sKmh:peak*3.6,distance20sM:sprint.odometer,
    drive20sWh:sprint.energyJ/3600,tire20sC:sprint.temp,tire20sWearPct:sprint.wear*100,
    brake40m:stopped===null?null:brake.odometer,brake40s:stopped,lockedS:locked*dt,
    brakeC:brake.brakeTemp,brakeWearPct:brake.brakeWear*100,
    turnSpeedKmh:distance*1.8,turnRadiusM:Math.abs(heading)>1e-5?distance/Math.abs(heading):null,
    peakLateralG:peakG,minRearN:minRear,maxRearN:maxRear,peakFlexDeg:twist*180/Math.PI,
    damageAfter8MpsPct:damage*100,damageRepairedPct:shop.damage*100,steps
  };
  for(const [key,value] of Object.entries(report)){
    if(key!=='profile'&&key!=='tires'&&value!==null&&!Number.isFinite(value))throw Error('Banc · mesure invalide '+key);
  }
  return report;
}
