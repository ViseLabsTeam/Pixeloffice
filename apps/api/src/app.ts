import Fastify from 'fastify';
import { attachRooms } from './rooms';
import { demoMap } from '@pixel-office/contracts/demo';

export function buildApp(logger = false) {
  const app = Fastify({ logger, bodyLimit: 64 * 1024 });
  const closeRooms=attachRooms(app.server);
  app.addHook('preClose',async()=>closeRooms());
  app.get('/healthz',async () => ({ status:'ok', stage:'I2', protocolVersion:1 }));
  app.get<{ Params: { version: string } }>('/maps/:version/manifest',{
    schema: { params: { type:'object', additionalProperties:false, required:['version'], properties:{ version:{ type:'string', pattern:'^[a-z0-9-]{1,128}$' } } } }
  },async (request,reply) => {
    if (request.params.version !== demoMap.mapVersion) return reply.code(404).send({ code:'MAP_NOT_FOUND' });
    reply.header('Cache-Control','no-cache');
    return demoMap;
  });
  return app;
}
