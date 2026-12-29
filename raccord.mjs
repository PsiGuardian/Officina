// Independent of WebGL and the game adapter graph.
async function setup(){
 const response=await fetch('/raccord',{cache:'no-store'})
 if(!response.ok)return
 const initial=await response.json()
 if(initial.linked)return
 const box=document.createElement('dialog')
 box.style.cssText='margin:auto;padding:24px;width:min(440px,85vw);background:#152631;color:#f5eee4;border:1px solid #749595;border-radius:12px;line-height:1.55'
 box.innerHTML=`<form style="display:grid;gap:12px">
 <strong>ARKHÉ Origins · dossier non relié</strong>
 <label>Chemin du dépôt sur la machine du serveur
 <input required name="directory" autocomplete="off" placeholder="/home/arch/Jeux/arkhe-origins" style="width:100%;padding:8px"></label>
 <small>Choisissez une installation de confiance contenant assets, src et package.json. Le serveur utilisera ce dossier pour cette session.</small>
 <span role="alert"></span><button>Vérifier et relier</button>
 <button type="button">Continuer sans le jeu</button></form>`
 const shortcut=document.createElement('button')
 shortcut.textContent='Relier Origins'
 shortcut.style.cssText='position:fixed;right:12px;bottom:12px;z-index:9999;background:#efb574;color:#152631;padding:8px'
 document.body.append(box,shortcut)
 const form=box.querySelector('form'),status=box.querySelector('span'),submit=form.querySelector('button')
 status.textContent=initial.error
 shortcut.onclick=()=>box.showModal()
 form.lastElementChild.onclick=()=>box.close()
 form.onsubmit=async ev=>{
  ev.preventDefault()
  submit.disabled=true
  status.textContent='Vérification des modèles…'
  try{
   const r=await fetch('/raccord',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({directory:form.elements.directory.value})})
   const data=await r.json()
   if(data.linked||r.status===409&& (await (await fetch('/raccord')).json()).linked)location.reload()
   else status.textContent=data.error
  }catch{status.textContent='Serveur inaccessible.'}
  finally{submit.disabled=false}
 }
 box.showModal()
}
setup().catch(console.warn)
