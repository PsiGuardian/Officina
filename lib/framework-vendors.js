// ARKHÉ Origins — selective, opt-in vendor registry. No imports during startup.
// Resolve handles before a simulation batch; never await a module inside a physics tick.
export const FRAMEWORK_PINS=Object.freeze({
  "hydros": "2283dd1ceb0756d182d0f0f01881dfc994455c28",
  "morphos": "f08e3c8d32c2ceba2389a7b1abe4c8312e5af6be",
  "zeta": "a82d5cca9631c03c2f9c7b511479ad024da25e3f",
  "coupling": "7412759e719ac779c9b23de31c70e5a308e4eb52"
});
export function createFrameworkRegistry({importModule=url=>import(url)}={}){
 const pending=new Map();
 function plugin(name){
  if(!Object.hasOwn(FRAMEWORK_PINS,name))throw RangeError('Unknown framework: '+name);
  if(!pending.has(name)){
   const url=new URL(`../vendor/frameworks/${name}/${FRAMEWORK_PINS[name]}/plugin.js`,import.meta.url).href;
   const task=Promise.resolve().then(()=>importModule(url)).then(mod=>{
    if(mod.manifest?.abi!==1||mod.manifest.framework!==name.toUpperCase()||typeof mod.loadCapability!=='function'||typeof mod.listCapabilities!=='function')throw Error('Vendor ABI mismatch: '+name);
    return mod;
   });
   pending.set(name,task);
   task.catch(()=>{if(pending.get(name)===task)pending.delete(name);});
  }
  return pending.get(name);
 }
 return Object.freeze({
  listFrameworks:()=>Object.keys(FRAMEWORK_PINS),
  listCapabilities:async name=>(await plugin(name)).listCapabilities(),
  loadCapability:async(name,id)=>(await plugin(name)).loadCapability(id)
 });
}
export const frameworks=createFrameworkRegistry();
