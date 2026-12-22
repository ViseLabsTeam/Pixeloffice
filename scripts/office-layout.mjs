// The artwork is authored on a 480 × 270 grid. Only world coordinates are scaled.
// Colliders on furniture are local to the PNG, including its transparent margins.
import { windows } from './art/office.mjs';
export const scale = 4;
export const point = (x,y) => ({ x:x*scale, y:y*scale });
export const rect = (x,y,width,height) => ({ shape:'rect',x,y,width,height });
const area = (x,y,w,h) => rect(x*scale,y*scale,w*scale,h*scale);
export const workstations = [[156,84],[264,84],[156,166],[264,166]];
export const objects = [];
function place(assetId, x, y, objectId=assetId) {
  objects.push({objectId,assetId,position:point(x,y)});
}
place('wall-furniture',0,0);
for (const [i,[x,y]] of workstations.entries()) place('desk-'+(i+1),x,y);
place('island',26,89);
place('sofa',31,155);
place('coffee-table',43,203);
place('meeting',356,91);
place('side-chairs',356,114,'meeting-chairs-north');
place('side-chairs',356,150,'meeting-chairs-south');
const pots = [
  [127,128,'plant'],[339,128,'plant'],[126,174,'flowers'],[340,174,'flowers'],
  [24,248,'flowers'],[118,248,'plant'],[188,254,'flowers'],[292,254,'flowers'],
  [365,252,'plant'],[452,252,'flowers']
];
for (const [i,[x,y,id]] of pots.entries()) place(id,x-16,y-34,'pot-'+i);

export const fixedColliders = [
  ['north-wall',0,0,480,65],['west-border',0,0,10,270],['east-border',470,0,10,270],['south-border',0,259,480,11],
  ['west-post',136,65,9,59],['east-post',336,65,9,59],
  ['west-divider',136,176,9,83],['east-divider',336,176,9,83],
  ['kitchen',13,65,88,13],['fridge',105,65,26,13],
  ['center-bookshelf-base',147,65,35,13],['printer',302,65,30,11],
  ['water',351,65,18,11],['palm',379,65,14,13],['board-footprint',409,65,51,15],
].map(([colliderId,...coords])=>({colliderId,area:area(...coords)}));

export const interactions = [
  { hotspotId:'board',kind:'board',label:'Abrir el pizarrón',area:area(402,80,64,21) },
  { hotspotId:'meeting',kind:'meeting',label:'Reunión Scrum',area:area(347,92,121,135) },
  ...workstations.map(([x,y],i)=>({
    hotspotId:'workstation-'+(i+1),kind:'computer',label:'Escritorio '+(i+1),area:area(x-5,y+40,70,28),
    // Top centre of the chair back in workstation(), including its alternating offset.
    seat:point(x+(i%2?34:27),y+29)
  }))
];
export const board = { cleanAssetId:'board-clean',dirtyAssetId:'board-dirty',position:point(404,25),scale,flipX:false };
// Leave out the mullions so that the carriages move behind them.
export const openings = windows.flatMap(([x,end])=>{
  const mid=Math.floor((x+end)/2);
  return [area(x,30,mid-1-x,14),area(mid+1,30,end-mid-1,14)];
});
