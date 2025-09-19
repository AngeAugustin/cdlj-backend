// src/routes/cotisation.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality

import { FastifyPluginAsync } from 'fastify';
import { CotisationController } from '../controllers/cotisation.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { PERMISSIONS } from '../config/constants';

const cotisationRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // @ts-ignore - Type compatibility issue between Fastify and custom middleware
  fastify.addHook('onRequest', requireAuth);

  // Créer une cotisation (Vicarial uniquement)
  fastify.post('/', {
    preHandler: [requirePermission(PERMISSIONS.CREATE_COTISATION) as any],
    schema: {
      body: {
        type: 'object',
        required: ['montant', 'moisDebut', 'moisFin'],
        properties: {
          montant: { type: 'number', minimum: 0 },
          moisDebut: { type: 'string', format: 'date' },
          moisFin: { type: 'string', format: 'date' }
        }
      }
    }
  }, CotisationController.create as any);

  // Lister les cotisations
  fastify.get('/', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          search: { type: 'string' },
          sortBy: { type: 'string' },
          sortOrder: { type: 'string', enum: ['asc', 'desc'] },
          vicariatId: { type: 'string' }
        }
      }
    }
  }, CotisationController.findAll as any);

  // Obtenir les statistiques des cotisations
  fastify.get('/statistics', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          year: { type: 'integer', minimum: 2000, maximum: 2100 },
          vicariatId: { type: 'string' }
        }
      }
    }
  }, CotisationController.getStatistics as any);

  // Obtenir une cotisation
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, CotisationController.findOne as any);

  // Obtenir les cotisations d'un vicariat
  fastify.get('/vicariat/:vicariatId', {
    schema: {
      params: {
        type: 'object',
        properties: {
          vicariatId: { type: 'string' }
        }
      }
    }
  }, async (request: any, reply: any) => {
    // Rediriger vers findAll avec le vicariatId dans la query
    const newRequest = {
      ...request,
      Querystring: { 
        ...request.query, 
        vicariatId: request.params.vicariatId 
      }
    };
    return CotisationController.findAll(newRequest, reply);
  });
};

export default cotisationRoutes;