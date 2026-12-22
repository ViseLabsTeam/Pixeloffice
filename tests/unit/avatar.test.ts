import { describe,expect,it } from 'vitest';
import { models, paintAvatar, parseAppearance, parts, styles, type Appearance } from '../../apps/web/src/avatar/art';

describe('molde de avatar',()=>{
  it('valida la selección restaurada y rechaza datos incompletos y tintes inválidos',()=>{
    const look=models[0]!.look;
    expect(parseAppearance({...look,other:123})).toEqual(look);
    for (const candidate of [undefined,{},null,{...look,eyes:'constructor'},{...look,skin:'#aabbcc'},{...look,hair:99}])
      expect(parseAppearance(candidate)).toBeUndefined();
  });

  it('mantiene las doce poses dentro de la cuadrícula y apoya los zapatos en el mismo punto',()=>{
    const looks:Appearance[]=models.map(m=>m.look);
    for (const part of parts) for(const value of Object.keys(styles[part]))looks.push({...models[0]!.look,[part]:value});
    for (const look of looks) {
      const feet=Array<number>(12).fill(0);
      const sprites=Array<string>(12).fill('');
      paintAvatar(look,(x,y,w,h,color)=>{
        if(x<0 || y<0 || x+w>72 || y+h>144 || (x%24)+w>24 || (y%36)+h>36)throw Error('Región fuera de la pose');
        if(color.length!==6)return; // Transparent floor shadow.
        const frame=Math.floor(y/36)*3+Math.floor(x/24);
        feet[frame]=Math.max(feet[frame]!,y%36+h);
        sprites[frame]+=String(x%24)+','+String(y%36)+color;
      });
      expect(feet).toEqual(Array(12).fill(34));
      expect(new Set(sprites).size).toBe(12);
    }
  });
});
