/** Public facial channels. Drivers own their clocks. */
export const labels={
 Blink_L:'Paupière gauche',Blink_R:'Paupière droite',Brow_L:'Sourcil gauche',Brow_R:'Sourcil droit',
 Smile:'Sourire',Smile_Open:'Sourire ouvert',Frown:'Tristesse',
 Viseme_A:'Bouche · A',Viseme_E:'Bouche · E',Viseme_I:'Bouche · I',Viseme_O:'Bouche · O',Viseme_U:'Bouche · U',
 Viseme_MBP:'Lèvres · M B P',Viseme_FV:'Dents · F V',Viseme_L:'Langue · L'
}
export const visemes=Object.keys(labels).filter(name=>name.startsWith('Viseme_'))
const moods=['Smile','Smile_Open','Frown']
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const sum=(values,keys)=>keys.reduce((total,k)=>total+(values[k]||0),0)
export function resolveExpression(input,blink=0){
 const output={}
 for(const [name,value] of Object.entries(input)){
  const v=clamp(value)
  output[name]=name.startsWith('Blink_')?v+(1-v)*blink:v
 }
 const moodScale=Math.max(1,sum(output,moods))
 for(const key of moods)if(key in output)output[key]/=moodScale
 const weight=(1-(output.Smile_Open||0))/Math.max(1,sum(output,visemes))
 for(const key of visemes)if(key in output)output[key]*=weight
 return output
}

// This is an artistic resting performance with reproducible timing.
// A short fixation drifts gently. The next one changes rapidly but smoothly.
const points=[[0,0],[.056,-.043],[.022,-.057],[-.103,.026],[-.087,.039],[.024,.016],[.053,-.023],[-.015,.002]]
const starts=[0,1.31,1.72,3.83,4.59,6.41,8.52,10.43,11.38]
export function sampleIdle(seconds){
 if(!Number.isFinite(seconds)||seconds<0)throw RangeError('Temps invalide')
 const t=seconds%11.38
 const i=starts.findLastIndex(time=>time<=t)
 const prev=points[(i+points.length-1)%points.length],next=points[i]
 const f=smooth((t-starts[i])/.085)
 const s=(a,b)=>a+(b-a)*f
 const envelope=smooth(seconds/.35)
 const blinkPulse=(start,offset=0)=>smooth((t-start-offset)/.077)*(1-smooth((t-start-offset-.095)/.142))
 const lids=offset=>blinkPulse(2.07,offset)+blinkPulse(6.36,offset)+.55*blinkPulse(6.705,offset)+blinkPulse(9.86,offset)
 const settle=envelope*(.5+.5*Math.sin(seconds*1.95))*smooth((t-1.6)/.28)*(1-smooth((t-4.1)/.4))
 return {
  gaze:envelope*(s(prev[0],next[0])+.005*Math.sin(seconds*8.6)),
  pitch:envelope*(s(prev[1],next[1])+.0035*Math.sin(seconds*7.1)),
  blink:lids(),blinkRight:lids(.006),
  browLeft:.059*settle,browRight:.037*settle,
  convergence:envelope*(.092+.048*Math.sin(seconds*1.2)),
  breath:envelope*.26*(1-Math.cos(seconds*1.41+.24*Math.sin(seconds*.79)))
 }
}

export function matchPose(current,previous){
 for(const [k,v] of Object.entries(current.pose))previous.pose[k]=Array.isArray(v)?v.slice():v
 Object.assign(previous.eyes,current.eyes)
 previous.idle.sample=current.idle.sample
 // Apply the shared coefficients after normalization even if some new channels
 // are unavailable on the reference. Never reinterpret them as another phoneme.
 const weights=resolveExpression(current.expression)
 for(const name of Object.keys(previous.expression))previous.expression[name]=weights[name]||0
 return Object.keys(weights).filter(k=>weights[k]>0&&!(k in previous.expression))
}
