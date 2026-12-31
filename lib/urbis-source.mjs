import {checkedSource} from './checked-source.mjs';

export const urbisPorts=Object.freeze([
 ...['solar-light','atmosphere-sky','caelum','luminis-profiles','urbis-sky'].map(n=>'src/lumen/'+n+'.mjs'),
 'assets/urbis/cumulus.webp','assets/urbis/daylight.hdr','src/road-passing.js','src/road-layout.js','src/urbis-traffic.js','src/urbis-light.js','src/urbis-drive.js'
]);
export const {prepare:prepareUrbisSource,serve:serveUrbisSource}=checkedSource({
 label:'URBIS',schema:'officina-urbis/1',paths:urbisPorts,
 manifestURL:'/urbis-manifest.json',prefix:'/urbis-source/'
});
