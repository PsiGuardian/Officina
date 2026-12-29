import {validateComparisonView} from './speculum-inspection.mjs';
export const surfaceColours=Object.freeze({plaster:'#dfd2ad',stone:'#93928a',timber:'#b28254',tile:'#67564f',concrete:'#9b9b93'});
export const specimen=Object.freeze({x:0,z:0,width:2.4,depth:.3,bottom:0,height:2});
export const views=Object.freeze({front:{camera:[2.8,1.8,4.2],target:[0,1,0]},raking:{camera:[3.5,1.55,1.4],target:[0,1,0]},close:{camera:[.7,1.35,1.4],target:[0,1,0]}});
export function validateLumenConfig(c){
 if(!c||!Object.hasOwn(surfaceColours,c.surface)||!['low','high'].includes(c.a)||!['low','high'].includes(c.b)||!Object.hasOwn(views,c.view)||!Number.isInteger(c.minute)||c.minute<0||c.minute>1439)throw Error('Configuration LUMEN incompatible');
 const v=validateComparisonView({...views[c.view],fov:48,ambient:1,sun:1,exposure:c.exposure,tone:c.tone,locked:true});
 return {surface:c.surface,a:c.a,b:c.b,view:c.view,minute:c.minute,exposure:v.exposure,tone:v.tone};
}
export function comparePixels(a,b,out){
 if(a.length!==b.length||a.length!==out.length||a.length%4!==0)throw Error('Images incompatibles');
 let changed=0,maximum=0,total=0;
 for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<3;j++){const v=Math.abs(a[i+j]-b[i+j]);d=Math.max(d,v);total+=v;out[i+j]=Math.min(255,4*v);}out[i+3]=255;if(d)changed++;maximum=Math.max(maximum,d);}
 return {changed,pixels:a.length/4,maxChannelDelta:maximum,meanChannelDelta:total/(3*a.length/4)};
}
export function validateLumenReplay(report,identity,revision='170'){
 if(report?.schema!=='officina-lumen-speculum/1'||report.rendererRevision!==revision||JSON.stringify(report.resolution)!=='[640,450]'||typeof report.identity?.sha256!=='string'||report.identity.sha256!==identity.sha256||JSON.stringify(report.identity.ports)!==JSON.stringify(identity.ports))throw Error('Source de présentation différente');
 return validateLumenConfig(report.config);
}
