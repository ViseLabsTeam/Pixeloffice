import { pixels } from './pixels.mjs';
import { tsImport } from 'tsx/esm/api';

const { directions, frameHeight, frameWidth, models, paintAvatar } =
  await tsImport('../../apps/web/src/avatar/art.ts', import.meta.url);

export { directions, frameHeight, frameWidth, models };
export function avatarSheet(model) {
  const sheet=pixels(frameWidth*3,frameHeight*directions.length);
  paintAvatar(model.look,sheet.box);
  return sheet;
}
