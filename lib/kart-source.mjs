import {checkedSource} from './checked-source.mjs';
const hydros='vendor/frameworks/hydros/2283dd1ceb0756d182d0f0f01881dfc994455c28/';
const js=(dir,names)=>names.split(' ').map(n=>dir+n+'.js');
export const kartPorts=Object.freeze([
 ...js('src/karting/','chapter apparel club carry-motion carry-contact carry-preview pilot-appearance panel controls view audio review race competition stewards drive model model-driver model-parts wordmark registration track track-view track-paddock'),
 ...['rental','electric','junior','race','offroad'].flatMap(id=>['','.lod1','.lod2'].map(suffix=>'assets/models/karting/'+id+suffix+'.glb')),
 ...['suit-m','suit-f','helmet','gloves','boots'].flatMap(id=>['','.lod2'].map(suffix=>'assets/models/karting/'+id+suffix+'.glb')),
 ...js('src/','eventum traversal-state competentia viator-input gpu-timer gpu-memory texture-sharing vehicle-lod development-notices framework-vendors steering-presentation contact-presentation terrain-photo road-photo'),
 'src/lumen/caelum.mjs','magna/humanum/corpus.mjs','magna/multitudo/incarnatio/style.mjs',
 'magna/multitudo/incarnatio/naturalitas.mjs','magna/multitudo/assets.json',
 ...[1,2,3,4,6,7,8].map(i=>'magna/multitudo/incarnatio/models/HUM-00'+i+'-LOD4.glb'),
 'magna/multitudo/models/HUM-005-LOD4.glb',
 ...js('frameworks/spectral/src/','sources random signal'),
 ...js(hydros,'contact plugin transmission numeric-kernel work-budget kinematics'),
 'vendor/frameworks/coupling/7412759e719ac779c9b23de31c70e5a308e4eb52/src/event-calendar.mjs',
 'assets/via/asphalt-albedo.webp','assets/via/asphalt-data.webp','assets/texturae/leafy-grass-albedo.webp'
]);
export const {prepare:prepareKartSource,serve:serveKartSource}=checkedSource({
 label:'VELOCITAS',schema:'officina-karting/1',paths:kartPorts,
 manifestURL:'/karting-manifest.json',prefix:'/karting-source/'
});
