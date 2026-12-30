import {createClub,liftSeconds,invitations,invite,book,releaseKart,startLift,advanceLift} from '../karting-source/src/karting/club.js';
import {profiles} from '../karting-source/src/karting/drive.js';
import {saveReport} from './kart-report.mjs';

// Explicit simulation steps. Only Origins mutates the club and validates requests.
export function mountClub(host,identity){
 host.innerHTML=`
 <div class="imm club">
  <section>
   <div class="tag">IMMERSIO · Scénario local</div>
   <h1>Parc du club</h1>
   <p>Les personnes sont des témoins de test. Chaque action utilise les règles du club d’Origins.</p>
   <table><thead><tr><th>Kart</th><th>Châssis</th><th>Statut</th><th>Détenteur</th></tr></thead><tbody id="fleet"></tbody></table>
   <h2>Équipage</h2><p id="members"></p>
   <h2>Historique · <span id="time"></span></h2>
   <ol id="log" reversed></ol>
  </section>
  <aside>
   <h1>Dialogue et réservation</h1>
   <div class="grid">
    <label>Confiance<input id="trust" type="range" min="0" max="100" value="90"></label>
    <label>Prudence<input id="prudence" type="range" min="0" max="100" value="20"></label>
    <label>Distance (m)<input id="distance" type="range" min="0" max="10" value="2" step=".5"></label>
    <label>Châssis<select id="profile"></select></label>
    <button id="race" class="span">Inviter Noor à courir</button>
    <button id="book">Réserver</button><button id="release">Restituer</button>
   </div>
   <h2>Passage du muret</h2>
   <progress id="progress" value="0" aria-label="Progression du portage"></progress>
   <div class="grid">
    <button id="help">Demander de l’aide</button><button id="lift">Soulever</button>
    <button id="step">Avancer de 1 s</button><button id="interrupt">Interrompre</button>
   </div>
   <output id="result" aria-live="polite"></output>
   <h2>Scénario</h2>
   <div class="grid">
    <button id="reset">Recommencer</button><button class="primary" id="save">Exporter JSON</button>
   </div>
  </aside>
 </div>`;
 const el=id=>host.querySelector('#'+id);
 for(const p of Object.values(profiles))el('profile').add(new Option(p.label,p.id));
 const actor={species:'human',health:100,age:25,x:0,z:0,skill:.75};
 const player={...actor,id:'bench-0',name:'Pilote',trust:90,prudence:20};
 const names={[player.id]:player.name,'bench-1':'Noor'};
 const labels={stolen:'Dérobé',available:'Libre',booked:'Réservé',lifting:'En portage'};
 el('progress').max=liftSeconds;
 let club,now,log;
 function render(){
  const rows=el('fleet');
  while(rows.rows.length>club.fleet.length)rows.deleteRow(-1);
  club.fleet.forEach((kart,index)=>{
   const row=rows.rows[index]??rows.insertRow();
   const fields=[kart.id,profiles[kart.profile]?.label??kart.profile,labels[kart.status]??kart.status,names[kart.holder]??kart.holder??'—'];
   fields.forEach((value,i)=>{
    const cell=row.cells[i]??row.insertCell();
    if(cell.textContent!==value)cell.textContent=value;
   });
  });
  el('progress').value=club.lift?.elapsed??(log.at(-1)?.done?liftSeconds:0);
  el('step').disabled=el('interrupt').disabled=!club.lift;
  el('members').textContent=invitations(club,player.id,now).map(m=>names[m.id]+' · '+(m.kind==='race'?'course':'portage')).join(' · ')||'Aucune invitation acceptée';
  el('time').textContent=now+' s';
 }
 function reset(){
  now=0;log=[];club=createClub();delete el('result').dataset.ok;
  el('log').replaceChildren();el('result').value='Choisissez un châssis pour rouler en solo ou invitez Noor.';
  render();
 }
 for(const id of ['distance','trust','prudence']){
  const input=el(id),label=input.parentElement.firstChild,title=label.textContent;
  input.oninput=()=>{label.textContent=title+' · '+input.value;};
  input.oninput();
 }
 const actions={
  race:guest=>invite(club,player,guest,'race',now),
  help:guest=>invite(club,player,guest,'lift',now),
  book:()=>book(club,player,el('profile').value,now),
  release:()=>releaseKart(club,player),
  lift:guest=>startLift(club,player,guest,now),
  step:()=>{now++;return advanceLift(club,1,true);},
  interrupt:()=>advanceLift(club,0,false)
 };
 for(const [name,act] of Object.entries(actions))el(name).onclick=()=>{
  const guest={...actor,id:'bench-1',name:'Noor',x:+el('distance').value,trust:+el('trust').value,prudence:+el('prudence').value};
  const {ok,message,done}=act(guest);
  log.push({name,now,guest,profile:el('profile').value,ok,message,done});
  const row=document.createElement('li');
  row.textContent=now+' s · '+el(name).textContent+' · '+message;
  el('log').prepend(row);
  el('result').value=message;el('result').dataset.ok=String(ok);
  render();
 };
 el('save').onclick=()=>saveReport(identity,'club',{now,player,log,club});
 el('reset').onclick=reset;
 reset();
 return {dispose(){host.replaceChildren();}};
}
