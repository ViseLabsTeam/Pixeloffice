import { describe,expect,it } from 'vitest';
import { balance,buy,coinMs,furnish,parseProgress,recordUse } from '../../apps/web/src/engine/progress';
import { catalog,familyIds,furnitureId } from '../../apps/web/src/engine/catalog';

describe('progreso de la oficina',()=>{
  it('conserva fracciones y cuenta una sola vez intervalos de pestañas superpuestas',()=>{
    const state=parseProgress(null);
    for(let start=0;start<coinMs-5000;start+=5000){
      recordUse(state,start,start+5000);
      recordUse(state,start+1000,start+4000);
    }
    expect(balance(state)).toBe(0);
    const next=parseProgress(JSON.parse(JSON.stringify(state)));
    recordUse(next,coinMs-7000,coinMs);
    recordUse(next,coinMs-5000,coinMs);
    expect([next.usedMs,balance(next)]).toEqual([coinMs,1]);
    recordUse(next,coinMs,coinMs*2);
    recordUse(next,coinMs*2,coinMs);
    expect(next.usedMs).toBe(coinMs);
    recordUse(next,coinMs*2,coinMs*2+5000);
    expect(next.usedMs).toBe(coinMs+5000);
  });
  it('valida fondos, inventario y restauración sin confiar en el saldo almacenado',()=>{
    const state=parseProgress({usedMs:coinMs,owned:['inventado','bunny'],balance:100,furniture:{sofa:'rustic'},rain:true});
    expect(state.owned).toEqual([]);
    expect(state.furniture).toEqual({});
    expect(state.rain).toBe(false);
    expect(buy(state,'inventado')).toBe(false);
    expect(buy(state,'bunny')).toBe(false);
    expect(furnish(state,'sofa-rustic')).toBe(false);
    expect(buy(state,'coffee-table-modern')).toBe(true);
    expect(balance(state)).toBe(0);
    expect(buy(state,'coffee-table-rustic')).toBe(false);
    state.usedMs+=coinMs*2;
    expect(buy(state,'coffee-table-modern')).toBe(false);
    expect(balance(state)).toBe(2);
    expect(parseProgress({...state,owned:[...state.owned,...state.owned]}).owned).toEqual(state.owned);
    expect(parseProgress({usedMs:-1,through:'NaN',owned:{}})).toEqual(parseProgress(null));
  });
  it('permite combinar familias y volver a la oficina original sin perder compras',()=>{
    expect(new Set(catalog.map(item=>item.id)).size).toBe(catalog.length);
    const state=parseProgress({usedMs:coinMs*catalog.reduce((sum,item)=>sum+item.price,0)});
    for(const item of catalog)expect(buy(state,item.id)).toBe(true);
    expect(balance(state)).toBe(0);
    const before=balance(state);
    for(const family of familyIds){
      for(const piece of ['sofa','coffee-table'] as const){
        const id=furnitureId(piece,family);
        expect(furnish(state,id)).toBe(true);
        expect(parseProgress(state).furniture[piece]).toBe(family);
      }
    }
    furnish(state,'sofa-modern');
    expect(state.furniture).toEqual({sofa:'modern','coffee-table':'cyber'});
    furnish(state,'sofa-modern');
    furnish(state,'coffee-table-cyber');
    expect(state.furniture).toEqual({});
    expect(balance(state)).toBe(before);
    expect(parseProgress(state).owned).toEqual(catalog.map(item=>item.id));
  });
});
