import {checkedSource} from './checked-source.mjs';

export const urbisPorts=Object.freeze([
 ...['solar-light','atmosphere-sky','caelum','luminis-profiles','urbis-sky'].map(n=>'src/lumen/'+n+'.mjs'),
 'assets/urbis/cumulus.webp','assets/urbis/daylight.hdr','src/lumen/season.mjs','src/spatium.js','src/road-passing.js','src/road-layout.js','src/urbis-traffic.js','src/urbis-light.js','src/urbis-drive.js'
]);
export const {prepare:prepareUrbisSource,serve:serveUrbisSource}=checkedSource({
 label:'URBIS',schema:'officina-urbis/1',paths:urbisPorts,
 manifestURL:'/urbis-manifest.json',prefix:'/urbis-source/'
});

// Separate admission so the junction can run without the HDR panorama.
export const signalPorts=[
 'src/lumen/season.mjs','src/spatium.js','src/gpu-timer.js','src/urbis-presentation.js','src/SignalBatch.mjs','src/urbis-traffic.js',
 'src/urbis-light.js','src/lumen/solar-light.mjs','src/road-layout.js',
 ...[0,1,2].map(n=>'assets/signalis/Signalis-III-LOD'+n+'.glb')
];
export const {prepare:prepareSignals,serve:serveSignals}=checkedSource({
 label:'SIGNALIS',schema:'officina-signalis/1',paths:signalPorts,
 manifestURL:'/signalis-manifest.json',prefix:'/signalis-source/'
});
