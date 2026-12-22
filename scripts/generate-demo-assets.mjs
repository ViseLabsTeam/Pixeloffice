import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { background, wallFurniture, train } from './art/office.mjs';
import { workstation, sofa, coffeeTable, board as boardArt, plant, flowers, island, meeting, sideChairs } from './art/props.mjs';
import { avatarSheet, models, directions, frameWidth, frameHeight } from './art/avatars.mjs';
import { scale, rect, point, objects, fixedColliders, interactions, openings, board, workstations } from './office-layout.mjs';

const output = new URL('../apps/web/public/assets/studio/',import.meta.url);
mkdirSync(output,{recursive:true});
const assets=[];
function exportImage(id,pixels) {
  const png=pixels.png();
  writeFileSync(new URL(id+'.png', output),png);
  return { imageUrl:'/assets/studio/'+id+'.png',contentHash:createHash('sha256').update(png).digest('hex'),
    sourceRect:rect(0,0,pixels.width,pixels.height) };
}
function register(assetId,image,options={}) {
  assets.push({schemaVersion:1,assetId,...image,pivot:point(0,0),worldScale:scale,layer:'world',sortAnchorY:0,
    colliders:[],depth:null,renderOrder:0,interaction:null,variant:'studio',...options});
}
function furniture(id,image,offset,...colliders) {
  register(id,exportImage(id,image),{colliders,depth:{axis:'y',offset,behindSide:'negative'}});
}

register('office-background',exportImage('office-background',background()),{layer:'ground'});
register('train',exportImage('train',train()));
register('wall-furniture',exportImage('wall-furniture',wallFurniture()));
for(const dirty of [false,true]){
  const id=dirty?board.dirtyAssetId:board.cleanAssetId;
  register(id,exportImage(id,boardArt(dirty)),{layer:'ground'});
}
for(const [i] of workstations.entries()) {
  furniture('desk-'+(i+1),workstation(i),32,rect(1,23,56,17),rect(i%2?24:17,40,20,17));
}
furniture('plant',plant(),30,rect(10,26,12,9));
furniture('flowers',flowers(),30,rect(9,26,14,9));
furniture('sofa',sofa(),30,rect(2,16,78,24));
furniture('coffee-table',coffeeTable(),22,rect(2,12,52,17));
furniture('island',island(),29,rect(1,17,83,17),...[12,36,60].map(x=>rect(x+1,34,15,10)));
furniture('meeting',meeting(),89,rect(16,22,70,77),rect(26,12,50,10),rect(26,99,50,18));
register('side-chairs',exportImage('side-chairs',sideChairs()),{
  renderOrder:-1,depth:{axis:'y',offset:20,behindSide:'negative'},
  colliders:[rect(1,12,20,16),rect(81,12,20,16)]
});

const avatars=models.map(model=>{
  const atlas=exportImage(model.id,avatarSheet(model));
  const views={},animations={};
  for (const [row,direction] of directions.entries()) {
    const frames=[0,1,2].map(column=>{
      const id=model.id+'-'+direction+'-'+column;
      register(id,atlas,{
        pivot:{x:frameWidth/2,y:34},variant:model.id,
        sourceRect:rect(column*frameWidth,row*frameHeight,frameWidth,frameHeight)
      });
      return id;
    });
    views[direction]=frames[0];
    animations[direction]=[1,0,2,0].map(i=>({assetId:frames[i],durationMs:125}));
  }
  return {avatarId:model.id,label:model.label,views,animations};
});

const mapVersion='demo-v6';
const scene={
  schemaVersion:2,mapVersion,sceneId:'office',name:'Estudio',logicalSize:{width:1920,height:1080},
  background:{assetId:'office-background',color:'#29243c'},
  spawnPoints:{entry:{...point(240,162),direction:'down'}},
  environments:[{environmentId:'main-office',name:'Oficina',area:rect(40,260,1840,776),communicationMode:'PROXIMITY'}],
  objects,doors:[],portals:[],presentationSurfaces:[],colliders:fixedColliders,
  interactions,windows:openings,train:{assetId:'train',travelMs:8500,pauseMs:15000},board
};
const map={schemaVersion:2,mapVersion,entry:{sceneId:'office',spawnId:'entry'},
  avatar:{models:avatars,footCollider:rect(-15,-12,30,12)},assets,scenes:[scene]};
writeFileSync(new URL('../packages/contracts/data/demo-map.json',import.meta.url),JSON.stringify(map,null,2)+'\n');
console.log(mapVersion,avatars.length,'avatares,',objects.length,'muebles,',assets.length,'regiones de imagen.');
