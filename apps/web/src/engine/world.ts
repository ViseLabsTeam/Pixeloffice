import { canCloseDoor, canOccupy, contains, facing, initialDoors, layoutScene, move, sceneColliders, type Direction, type Layout, type MapBundle, type Point, type Rect, type Scene, type Workstation } from '@pixel-office/contracts';

import { Companion, type PetConfig } from './companion';

// I1 is a local spatial preview. I2 will reconcile this state with authenticated snapshots.
export class LocalWorld {
  scene: Scene;
  position: Point;
  direction: Direction;
  avatar: MapBundle['avatar']['models'][number];
  companion?:Companion;
  desk?:Workstation;
  sittingTime=0;
  // Keep the walkable footprint for collision checks and server reconciliation.
  // The renderer moves the seated figure behind the chair back.
  useDesk(desk?:Workstation){
    if(this.desk===desk)return;
    this.desk=desk;
    this.sittingTime=0;
    if(desk){
      this.moving=false;
      this.companion?.settle(desk.seat,this.position);
    }else this.companion?.wake(this.position);
  }
  setPet(config:PetConfig){
    this.companion=config.kind==='none'?undefined:new Companion(config,this.position,this.colliders);
    if(this.desk)this.companion?.settle(this.desk.seat,this.position);
  }
  moving = false;
  boardDirty = false;
  layout?:Layout;
  displayName = '';
  readonly doors: Record<string, boolean>;
  colliders: Rect[];
  transitioning = false;
  private cooldownUntil = 0;
  private blockedPortal: string | undefined;
  private destroyed = false;

  constructor(readonly map: MapBundle) {
    const scene = map.scenes.find(item => item.sceneId === map.entry.sceneId);
    const spawn = scene?.spawnPoints[map.entry.spawnId];
    if (!scene || !spawn) throw new Error('Entrada de mapa inválida');
    this.scene = scene; this.position = { x: spawn.x, y: spawn.y }; this.direction = spawn.direction;
    this.avatar = map.avatar.models[0]!;
    this.doors = initialDoors(map);
    this.colliders = sceneColliders(map, scene, this.doors);
  }
  step(input: Point, seconds: number): boolean {
    if (this.transitioning || this.destroyed) { this.moving = false; return false; }
    if(this.desk){
      this.sittingTime+=seconds;
      this.companion?.step(this.position,false,seconds);
      return false;
    }
    const next = move(this.map, this.scene, this.position, input, seconds, this.colliders, this.companion?.record);
    const direction = facing(input, this.direction);
    this.moving = next.x !== this.position.x || next.y !== this.position.y;
    const changed = this.moving || direction !== this.direction;
    this.position = next; this.direction = direction;
    this.companion?.step(next,this.moving,seconds);
    return changed;
  }
  setLayout(layout?:Layout){
    if(this.layout===layout)return;
    this.layout=layout;
    const base=this.map.scenes.find(scene=>scene.sceneId===this.map.entry.sceneId)!;
    this.scene=layout?layoutScene(base,layout):base;
    const spawn=this.scene.spawnPoints[this.map.entry.spawnId]!;
    this.position={x:spawn.x,y:spawn.y};
    this.direction=spawn.direction;
    this.moving=false;
    this.desk=undefined;
    this.colliders=sceneColliders(this.map,this.scene,this.doors);
    if(this.companion)this.setPet(this.companion.config);
  }
  nearbyDoor() {
    return this.scene.doors.find(door => contains(door.interactionArea, this.position));
  }
  nearbyInteraction() {
    return this.scene.interactions.find(item => contains(item.area, this.position));
  }
  activateInteraction(): string | undefined {
    const item = this.nearbyInteraction();
    if (!item) return;
    // The editor owns the document; merely approaching/opening never changes its ink.
    if (item.kind === 'board') return 'Abrir el pizarrón.';
    return item.label;
  }
  toggleDoor(): string | undefined {
    if (this.transitioning || this.destroyed) return;
    const door = this.nearbyDoor();
    if (!door) return;
    const open = this.doors[door.doorId];
    if (open && !canCloseDoor(this.map, door, [this.position])) return 'No se puede cerrar la puerta mientras la ocupás.';
    this.doors[door.doorId] = !open;
    this.colliders = sceneColliders(this.map, this.scene, this.doors);
    return open ? 'Puerta cerrada.' : 'Puerta abierta. Avanzá para cruzar.';
  }
  async transition(prepare: (scene: Scene) => Promise<void>, now: number): Promise<boolean> {
    if (this.transitioning || this.destroyed) return false;
    const portal = this.scene.portals.find(item => contains(item.area, this.position));
    if (!portal) { this.blockedPortal = undefined; return false; }
    if (this.blockedPortal === portal.portalId || now < this.cooldownUntil || !this.doors[portal.doorId]) return false;
    this.blockedPortal = portal.portalId;
    const destination = this.map.scenes.find(item => item.sceneId === portal.destinationSceneId);
    const spawn = destination?.spawnPoints[portal.destinationSpawnId];
    if (!destination || !spawn) throw new Error('Destino no disponible; permanecés en la escena actual.');
    const colliders = sceneColliders(this.map, destination, this.doors);
    if (!canOccupy(this.map, destination, spawn, colliders)) throw new Error('Entrada bloqueada; permanecés en la escena actual.');
    this.transitioning = true;
    try {
      await prepare(destination);
      if (this.destroyed) return false;
      this.scene = destination; this.position = { x: spawn.x, y: spawn.y }; this.direction = spawn.direction; this.moving = false;
      this.colliders = colliders;
      if(this.companion)this.setPet(this.companion.config);
      this.cooldownUntil = now + 400; this.blockedPortal = undefined;
      return true;
    } finally { this.transitioning = false; }
  }
  destroy() { this.destroyed = true; }
}
