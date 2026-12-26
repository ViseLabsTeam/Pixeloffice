import { createServer } from 'node:http';
import { attachRooms } from './rooms';
import { functionPath } from '@pixel-office/contracts';

// Vercel passes both HTTP health checks and WebSocket upgrades to this server.
const live = createServer((_request, response) => {
  response.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'});
  response.end(JSON.stringify({status:'ok',protocolVersion:1}));
});
attachRooms(live,30_000,functionPath);
export default live;
