import { type Asset, type MapBundle, type Scene } from '@pixel-office/contracts';

const MAX_BITMAP_BYTES = 64 * 1024 * 1024;
export class AssetCache {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly atlases = new Map<string, HTMLImageElement>();
  private bytes = 0;
  private destroyed = false;
  constructor(private readonly map: MapBundle) {}

  async prepare(scene: Scene): Promise<void> {
    const ids = new Set([
      scene.background.assetId, scene.board.cleanAssetId, scene.board.dirtyAssetId, scene.train.assetId,
      ...scene.objects.map(item => item.assetId),
      ...scene.doors.flatMap(door => [door.closedAssetId, door.openAssetId])
    ]);
    for (const model of this.map.avatar.models) {
      for (const id of Object.values(model.views)) ids.add(id);
      for (const frames of Object.values(model.animations)) for (const frame of frames) ids.add(frame.assetId);
    }
    const groups = new Map<string, Asset[]>();
    for (const asset of this.map.assets) {
      if (!ids.has(asset.assetId) || this.images.has(asset.assetId)) continue;
      const group = groups.get(asset.imageUrl) ?? [];
      group.push(asset);
      groups.set(asset.imageUrl, group);
    }
    await Promise.all([...groups].map(([url, regions]) => this.load(url, regions)));
  }

  private async load(url: string, regions: Asset[]) {
    if (this.destroyed) throw new Error('Carga cancelada');
    let image = this.atlases.get(url);
    if (!image) {
      image = new Image();
      image.src = url;
      await image.decode();
      if (this.destroyed) { image.src = ''; return; }
      const bytes = image.naturalWidth * image.naturalHeight * 4;
      if (this.bytes + bytes > MAX_BITMAP_BYTES) { image.src = ''; throw new Error('Se excedió el presupuesto de imágenes de esta demostración.'); }
      this.atlases.set(url, image);
      this.bytes += bytes;
    }
    for (const { assetId, sourceRect: rect } of regions) {
      if (rect.x + rect.width > image.naturalWidth || rect.y + rect.height > image.naturalHeight) throw new Error('Región inválida: ' + assetId);
      this.images.set(assetId, image);
    }
  }
  get(id: string): HTMLImageElement {
    const image = this.images.get(id);
    if (!image) throw new Error('Imagen no cargada: ' + id);
    return image;
  }
  destroy() {
    this.destroyed = true;
    this.atlases.forEach(image => { image.src = ''; });
    this.atlases.clear(); this.images.clear(); this.bytes = 0;
  }
}
