const sharp=require('sharp'),fs=require('fs')
const {rows}=require('../results/measurements.json')
;(async()=>{
 const report=[]
 for(const n of [10,25,50,100,250]){
  const [a,b]=await Promise.all(['base','gpu'].map(v=>sharp('results/'+n+'-'+v+'.png').ensureAlpha().raw().toBuffer()))
  let pixels=0,peak=0,total=0
  for(let i=0;i<a.length;i+=4){
   let changed=false
   for(let j=0;j<3;j++){
    const d=Math.abs(a[i+j]-b[i+j]);if(d)changed=true;peak=Math.max(peak,d);total+=d
   }
   if(changed)pixels++
  }
  const [base,gpu]=[true,false].map(flag=>rows.find(r=>r.n===n&&r.classic===flag).median)
  report.push({n,base,gpu,timeSaved:100*(1-gpu.ms/base.ms),pixels,peak,meanRGB:total/(640*360*3)})
 }
 fs.writeFileSync('results/report.json',JSON.stringify(report,null,2))
 console.table(report.map(x=>[x.n,x.timeSaved,x.pixels,x.peak,x.meanRGB]))
 const text=(x,y,t,size,color='#f2f1e9',align='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'" font-family="DejaVu Sans">'+t+'</text>'
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="1030"><rect width="100%" height="100%" fill="#111e26"/>'
 s+=text(36,52,'ARKHÉ ORIGINS    /    HUMANUM IV.8    •    MULTITUDO',23,'#efc68b')+text(36,109,'250 habitants à géométrie identique',44)
 s+=text(36,162,'Rendu individuel    ·    2 768 appels',25)+text(684,162,'Instanciation et occlusion    ·    29 appels',25,'#8de1c7')
 s+=text(36,608,'Temps médian par image en millisecondes',29)+text(36,645,'Chromium 131 · SwiftShader · 640 × 360 · LOD 4 · 7 images mesurées après 2 échauffements',21,'#b3c5ce')
 const cols=[36,451,693,916,1125,1320]
 ;['Habitants','Individuel','IV.8','Gain','Occultés','Appels IV.8'].forEach((t,i)=>s+=text(cols[i],700,t,21,'#efc68b',i?'end':'start'))
 for(const [j,r] of report.entries()){
  const y=748+j*47
  s+='<path d="M36 '+(y-33)+'h1284" stroke="#30434c"/>'
  const f=v=>v.toLocaleString('fr-FR',{maximumFractionDigits:1})
  ;[r.n,f(r.base.ms),f(r.gpu.ms),f(r.timeSaved)+' %',r.gpu.occluded,r.gpu.calls].forEach((t,i)=>s+=text(cols[i],y,t,24,i===3?'#8de1c7':'#f2f1e9',i?'end':'start'))
 }
 s+=text(36,1000,'Temps de rendu logiciel avec lecture des pixels. Aucun GPU physique mesuré.',20,'#b3c5ce')+'</svg>'
 await sharp(Buffer.from(s)).composite(['base','gpu'].map((v,i)=>({input:'results/250-'+v+'.png',left:36+i*648,top:183}))).png().toFile('results/HUM-005-IV8-Comparatif.png')
})()
