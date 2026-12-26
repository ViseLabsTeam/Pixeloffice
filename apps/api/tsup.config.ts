import { defineConfig } from 'tsup';
export default defineConfig({ entry:['src/main.ts','src/live.ts'], format:['esm'], platform:'node', target:'node22', outDir:'dist', noExternal:[/^@pixel-office\/contracts/] });
