// Courbes de mise en scène, longueurs en mètres et angles en radians.
// Les profils règlent la garde. Ils ne constituent pas un arbitre de règlement.
export const styles={
 boxing:{width:.125,depth:.19,hand:.154,chin:.045,knee:.099,yaw:.29},
 kick:{width:.148,depth:.145,hand:.17,chin:.052,knee:.084,yaw:.19},
 sanda:{width:.16,depth:.17,hand:.21,chin:.09,knee:.113,yaw:.235},
 mma:{width:.17,depth:.13,hand:.215,chin:.105,knee:.126,yaw:.17}
}
export const combos={single:[],oneTwo:[[0,'l'],[1,'r']],triple:[[0,'l'],[1,'r'],[8,'l']],mixed:[[0,'l'],[1,'r'],[31,'r']]}
export function ease(x){
 const t=Math.max(0,Math.min(1,x))
 return t*t*(3-2*t)
}
export function pulse(i,start,peak,end){
 return ease((i-start)/(peak-start))*ease((end-i)/(end-peak))
}
export function motion(i,arm,side,partner,config){
 const style=styles[config.style],strike=pulse(i,arm?5:6,16,arm?28:27)
 const travel=pulse(i,0,15,32),hip=pulse(i,2,14,30)
 const gather=pulse(i,0,5,11),push=partner?0:1
 const slip=partner&&config.defense==='slip'?pulse(i,5,16,31):0
 const recoil=partner?config.hit*pulse(i,16,20,32):0
 const step=(partner?config.defense==='back'?.145:0:config.step==='in'?.13:config.step==='out'?-.11:0)
 const body=step*travel
 const support=ease(i/8)*ease((32-i)/9)
 const plant=arm?0:support
 const yaw=-style.yaw-side*push*((arm?.30:.66)*hip-.085*gather)
 return {style,slip,recoil,step,body,yaw,hip,travel,gather,strike:push*strike,
  shoulder:push*(-side*((arm?.40:-.26)*pulse(i,4,16,29)-.08*gather)),
  shift:partner?side*.085*slip:arm?side*(.018*gather-.035*hip):-side*(style.width+.012)*plant,
  drive:partner?-recoil*.054:arm?.073*hip-.031*gather:(-side*style.depth-.018)*plant+.012*hip,
  drop:style.knee+.026*gather*push+.043*slip+.016*recoil,
  pivot:push*side*(arm?.24:-.72)*hip,
  foot(s){
   const first=(step>0)===(s>0)
   const phase=first?pulse(i,0,10,32):pulse(i,4,19,32)
   return {z:s*style.depth+step*phase,lift:Math.abs(step)*.15*Math.sin(Math.PI*phase)}
  }}
}
export function duration(arm,speed){return (arm?860:1230)/speed}
