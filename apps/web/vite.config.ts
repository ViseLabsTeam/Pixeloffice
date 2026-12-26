import { defineConfig } from 'vite';
import { tsImport } from 'tsx/esm/api';
import type { EventEmitter } from 'node:events';

// Keep the server-only transport out of the Vite config bundle and browser graph.
async function serveRooms(server:EventEmitter|null){
  if(!server)return;
  const {attachRooms}=await tsImport('../api/src/rooms.ts',import.meta.url) as typeof import('../api/src/rooms');
  attachRooms(server);
}
export default defineConfig({
  define: { 'import.meta.env.OFFICE_FUNCTION': JSON.stringify(process.env.VERCEL === '1') },
  build: { target: 'es2022' },
  plugins:[{
    name:'office-rooms',
    configureServer(server){ return serveRooms(server.httpServer); },
    configurePreviewServer(server){ return serveRooms(server.httpServer); }
  }]
});
