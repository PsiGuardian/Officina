import {checkedSource} from './checked-source.mjs';
export const lumenPorts=Object.freeze([
 'src/materia-presentation.js','src/architecture-photo.js','src/lumen/solar-light.mjs',
 'src/lumen/caelum.mjs','src/lumen/photorealismus.mjs','src/lumen/luminis-profiles.mjs'
]);
export const {prepare:prepareLumenSource,serve:serveLumenSource}=checkedSource({
 label:'LUMEN',schema:'officina-lumen-render/1',paths:lumenPorts,
 manifestURL:'/speculum-lumen-manifest.json',prefix:'/speculum-lumen-adapters/',
 route:path=>path.split('/').pop()
});
