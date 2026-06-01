import { FastifyInstance, FastifyRequest } from 'fastify';
import { MOCK_CAPABILITY_PROFILE } from '../mockData.js';
import { CapabilityProfile } from '../types.js';

let profile: CapabilityProfile = { ...MOCK_CAPABILITY_PROFILE };

export async function profileRoutes(fastify: FastifyInstance) {
  fastify.get('/profile', async () => {
    return profile;
  });

  fastify.put('/profile', async (request: FastifyRequest) => {
    const body = request.body as Partial<CapabilityProfile>;
    profile = { ...profile, ...body };
    return profile;
  });
}
