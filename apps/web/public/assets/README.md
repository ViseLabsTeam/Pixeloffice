# Estudio · demo-v6

Los PNG de `studio/` se generan desde la raíz del proyecto.

```sh
node scripts/generate-demo-assets.mjs
npm run validate:assets
```

El generador actualiza los PNG y `packages/contracts/data/demo-map.json` en una sola ejecución. El escenario se edita en `scripts/art/` y el molde de los personajes en `apps/web/src/avatar/art.ts`. Cada avatar ocupa un atlas de 72 × 144 con tres columnas de 24 píxeles y cuatro filas de 36 píxeles. El editor genera el diseño personalizado en memoria con el mismo molde.

Ver [geometría y animación](../../../../docs/ajuste-mapa-oficina.md).
