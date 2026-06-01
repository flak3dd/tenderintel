import { FastifyInstance, FastifyRequest } from 'fastify';
import { db } from '../services/db.js';
import { CapabilityProfile } from '../types.js';

const EMPTY_PROFILE: CapabilityProfile = {
  id: '00000000-0000-0000-0000-000000000002',
  user_id: '00000000-0000-0000-0000-000000000001',
  name: 'My Organisation',
  unspsc_categories: [],
  certifications: [],
  geo_regions: [],
  min_contract_value: null,
  max_contract_value: null,
  description: null,
};

export async function profileRoutes(fastify: FastifyInstance) {
  fastify.get('/profile', async () => {
    const profile = await db.queryOne<CapabilityProfile>(
      `SELECT * FROM capability_profiles WHERE user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1`
    );
    return profile ?? EMPTY_PROFILE;
  });

  fastify.put('/profile', async (request: FastifyRequest) => {
    const body = request.body as Partial<CapabilityProfile>;

    const existing = await db.queryOne<CapabilityProfile>(
      `SELECT id FROM capability_profiles WHERE user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1`
    );

    if (existing) {
      await db.query(
        `UPDATE capability_profiles SET
           name = COALESCE($1, name),
           unspsc_categories = COALESCE($2, unspsc_categories),
           certifications = COALESCE($3, certifications),
           geo_regions = COALESCE($4, geo_regions),
           min_contract_value = $5,
           max_contract_value = $6,
           description = $7
         WHERE user_id = '00000000-0000-0000-0000-000000000001'`,
        [
          body.name ?? null,
          body.unspsc_categories ?? null,
          body.certifications ?? null,
          body.geo_regions ?? null,
          body.min_contract_value ?? null,
          body.max_contract_value ?? null,
          body.description ?? null,
        ]
      );
    } else {
      const id = `cp-${Date.now()}`;
      await db.query(
        `INSERT INTO capability_profiles (id, user_id, name, unspsc_categories, certifications, geo_regions, min_contract_value, max_contract_value, description)
         VALUES ($1, '00000000-0000-0000-0000-000000000001', $2, $3, $4, $5, $6, $7, $8)`,
        [
          id,
          body.name ?? 'My Organisation',
          body.unspsc_categories ?? [],
          body.certifications ?? [],
          body.geo_regions ?? [],
          body.min_contract_value ?? null,
          body.max_contract_value ?? null,
          body.description ?? null,
        ]
      );
    }

    const updated = await db.queryOne<CapabilityProfile>(
      `SELECT * FROM capability_profiles WHERE user_id = '00000000-0000-0000-0000-000000000001' LIMIT 1`
    );
    return updated ?? { ...EMPTY_PROFILE, ...body };
  });
}
