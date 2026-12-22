import { assetById, type Asset, type Direction, type Door, type DoorStates, type MapBundle, type Point, type Rect, type Scene } from './map';

export const MOVEMENT_SPEED = 240;
export const MAX_STEP_SECONDS = 0.1;

export function worldRect(rect: Rect, position: Point, scale = 1): Rect {
  return { shape: 'rect', x: position.x + rect.x * scale, y: position.y + rect.y * scale, width: rect.width * scale, height: rect.height * scale };
}
export function objectRect(rect: Rect, asset: Asset, position: Point): Rect {
  return worldRect({ ...rect, x: rect.x-asset.pivot.x, y: rect.y-asset.pivot.y },position,asset.worldScale);
}
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
export function contains(rect: Rect, point: Point): boolean {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}
export function normalizeInput(input: Point): Point {
  if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) return { x: 0, y: 0 };
  const magnitude = Math.max(1, Math.hypot(input.x, input.y));
  return { x: input.x / magnitude, y: input.y / magnitude };
}
export function facing(input: Point, previous: Direction): Direction {
  if (!input.x && !input.y) return previous;
  const horizontal = input.x > 0 ? 'right' : 'left';
  const vertical = input.y > 0 ? 'down' : 'up';
  if (Math.abs(input.x) === Math.abs(input.y) && (previous === horizontal || previous === vertical)) return previous;
  return Math.abs(input.x) > Math.abs(input.y) ? horizontal : vertical;
}
export function sceneColliders(map: MapBundle, scene: Scene, doors: DoorStates): Rect[] {
  const result = [...scene.colliders.map(item => item.area), ...scene.objects.flatMap(object => {
    const asset = assetById(map, object.assetId);
    return asset.colliders.map(rect => objectRect(rect, asset, object.position));
  })];
  for (const door of scene.doors) {
    const asset = assetById(map, doors[door.doorId] ? door.openAssetId : door.closedAssetId);
    result.push(...asset.colliders.map(rect => objectRect(rect, asset, door.position)));
  }
  return result;
}
export function canOccupy(map: MapBundle, scene: Scene, position: Point, colliders: Rect[]): boolean {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) return false;
  const foot = worldRect(map.avatar.footCollider, position);
  if (foot.x < 0 || foot.y < 0 || foot.x + foot.width > scene.logicalSize.width || foot.y + foot.height > scene.logicalSize.height) return false;
  return !colliders.some(rect => overlaps(rect, foot));
}
// Stop exactly on the first face crossed. Resolve the other axis independently
// so that diagonal input still slides along obstacles and around corners.
function slide(position:Point, axis:'x'|'y', distance:number, foot:Rect, limit:number, solids:Rect[]) {
  if (!distance) return position[axis];
  const across=axis==='x'?'y':'x';
  const length=axis==='x'?'width':'height';
  const breadth=axis==='x'?'height':'width';
  const near=position[across]+foot[across], far=near+foot[breadth];
  const from=position[axis];
  let to=Math.max(-foot[axis],Math.min(from+distance,limit-foot[axis]-foot[length]));
  for (const solid of solids) {
    if (far<=solid[across] || near>=solid[across]+solid[breadth]) continue;
    if (distance>0) {
      const stop=solid[axis]-foot[axis]-foot[length];
      if (from<=stop && stop<to) to=stop;
    } else {
      const stop=solid[axis]+solid[length]-foot[axis];
      if (from>=stop && stop>to) to=stop;
    }
  }
  return to;
}

// The same pure geometry is used by I1 locally and is available to the I2 authority.
export function move(map: MapBundle, scene: Scene, position: Point, input: Point, seconds: number, colliders: Rect[], onStep?: (position:Point)=>void): Point {
  const vector = normalizeInput(input);
  const dt = Number.isFinite(seconds) ? Math.max(0, Math.min(MAX_STEP_SECONDS, seconds)) : 0;
  const dx = vector.x * MOVEMENT_SPEED * dt;
  const dy = vector.y * MOVEMENT_SPEED * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
  const next = { ...position };
  const foot = map.avatar.footCollider;
  for (let step = 0; step < steps; step++) {
    next.x=slide(next,'x',dx/steps,foot,scene.logicalSize.width,colliders);
    next.y=slide(next,'y',dy/steps,foot,scene.logicalSize.height,colliders);
    onStep?.(next);
  }
  return next;
}
export function canCloseDoor(map: MapBundle, door: Door, positions: Point[]): boolean {
  const asset = assetById(map, door.closedAssetId);
  return !positions.some(position => asset.colliders.some(rect => overlaps(objectRect(rect, asset, door.position), worldRect(map.avatar.footCollider, position))));
}
export function spriteRect(map: MapBundle, assetId: string, position: Point): Rect {
  const asset = assetById(map, assetId);
  return objectRect({shape:'rect',x:0,y:0,width:asset.sourceRect.width,height:asset.sourceRect.height},asset,position);
}
export function isBehindObject(asset: Asset, objectPosition: Point, avatarFeet: Point): boolean {
  if (!asset.depth) return false;
  const behind=(rule:NonNullable<Asset['depth']>)=>{
    const reference=objectPosition[rule.axis]+rule.offset*asset.worldScale;
    return rule.behindSide==='positive'?avatarFeet[rule.axis]>reference:avatarFeet[rule.axis]<reference;
  };
  // A secondary line restricts the first one (for example, the chair side of
  // the lateral desk stays in front even when the avatar is north of it).
  return behind(asset.depth) && (!asset.depth.secondary || behind(asset.depth.secondary));
}
