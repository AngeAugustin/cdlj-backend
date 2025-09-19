// src/routes/paroisse.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { ParoisseController } from '../controllers/paroisse.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { handleFileUpload } from '../middlewares/upload.middleware';
import { ROLES, UPLOAD_PATHS, FILE_SIZE_LIMITS, ALLOWED_FILE_TYPES } from '../config/constants';

const paroisseRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Créer une paroisse (Diocésain et SuperAdmin)
  fastify.post('/', {
    preHandler: [
      requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any,
      handleFileUpload({
        fieldName: 'logo',
        maxFileSize: FILE_SIZE_LIMITS.LOGO,
        allowedTypes: [...ALLOWED_FILE_TYPES.IMAGES],
        uploadPath: UPLOAD_PATHS.LOGOS
      }) as any
    ],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'cure', 'vicariatId'],
        properties: {
          nom: { type: 'string' },
          cure: { type: 'string' },
          vicariatId: { type: 'string' }
        }
      }
    }
  }, ParoisseController.create as any);

  // Lister les paroisses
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
  }, ParoisseController.findAll as any);

  // Obtenir une paroisse
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ParoisseController.findOne as any);

  // Mettre à jour une paroisse (Diocésain et SuperAdmin)
  fastify.put('/:id', {
    preHandler: [
      requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any,
      handleFileUpload({
        fieldName: 'logo',
        maxFileSize: FILE_SIZE_LIMITS.LOGO,
        allowedTypes: [...ALLOWED_FILE_TYPES.IMAGES],
        uploadPath: UPLOAD_PATHS.LOGOS
      }) as any
    ],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ParoisseController.update as any);

  // Supprimer une paroisse (Diocésain et SuperAdmin)
  fastify.delete('/:id', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ParoisseController.delete as any);

  // Obtenir les statistiques d'une paroisse
  fastify.get('/:id/statistics', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ParoisseController.getStatistics as any);
};

export default paroisseRoutes;