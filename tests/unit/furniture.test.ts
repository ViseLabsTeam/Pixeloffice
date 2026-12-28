import { describe,expect,it } from 'vitest';
import { animated, catalog, familyIds, furnitureId, pieceIds, pieces, product } from '../../apps/web/src/engine/catalog';
import { balance, buy, coinMs, furnish, parseProgress } from '../../apps/web/src/engine/progress';
import { clockAngles } from '../../apps/web/src/rendering/motion';

describe('familias del estudio',()=>{
  it('ofrece todas las piezas en las cinco familias, con una sola compra por variante',()=>{
    expect(pieceIds).toHaveLength(20);
    expect(catalog.filter(item=>item.category==='furniture'&&animated(item.piece))).toHaveLength(25);
    for(const family of familyIds){
      const state=parseProgress({usedMs:100*coinMs});
      for(const piece of pieceIds){
        const id=furnitureId(piece,family);
        expect(product(id)).toMatchObject({piece,family,price:pieces[piece].price});
        expect(furnish(state,id)).toBe(false);
        expect(buy(state,id)).toBe(true);
        expect(furnish(state,id)).toBe(true);
        expect(buy(state,id)).toBe(false);
      }
      expect(parseProgress(state)).toEqual(state);
      const cost=pieceIds.reduce((sum,piece)=>sum+pieces[piece].price,0);
      for(const piece of pieceIds)expect(furnish(state,furnitureId(piece,family))).toBe(true);
      expect(state.furniture).toEqual({});
      expect(balance(state)).toBe(100-cost);
    }
  });
  it('restaura compras previas y cambia un único elemento entre dos familias',()=>{
    const state=parseProgress({usedMs:10*coinMs,owned:['sofa-rustic','coffee-table-modern','bunny'],
      furniture:{sofa:'rustic','coffee-table':'modern',clock:'future'}});
    expect(balance(state)).toBe(4);
    for(const id of ['pots-modern','pots-future']){
      expect(buy(state,id)).toBe(true);
      expect(furnish(state,id)).toBe(true);
    }
    expect(parseProgress(state).furniture).toEqual({sofa:'rustic','coffee-table':'modern',pots:'future'});
    expect(balance(state)).toBe(2);
    expect(state.owned).toContain('bunny');
  });
});

describe('hora de los relojes',()=>{
  it('usa la hora local y mueve las agujas menores con los minutos y los segundos',()=>{
    expect(clockAngles(new Date(2026,6,8,0,0,0))).toEqual({hour:0,minute:0,second:0});
    const angles=clockAngles(new Date(2026,6,8,15,30,15));
    expect(angles.hour).toBeCloseTo((3+30.25/60)*Math.PI/6);
    expect(angles.minute).toBeCloseTo(30.25*Math.PI/30);
    expect(angles.second).toBeCloseTo(Math.PI/2);
  });
});
