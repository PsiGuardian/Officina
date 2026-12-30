// The source digest binds exported observations to the verified Origins files.
export function saveReport(identity,name,observations){
 const payload={schema:'officina-immersion/'+name+'/1',source:identity.sha256,...observations};
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
 a.download='immersio-'+name+'.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
