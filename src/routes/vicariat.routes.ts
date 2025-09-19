// src/routes/vicariat.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { VicariatController } from '../controllers/vicariat.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { handleFileUpload } from '../middlewares/upload.middleware';
import { ROLES, UPLOAD_PATHS, FILE_SIZE_LIMITS, ALLOWED_FILE_TYPES } from '../config/constants';

const vicariatRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Créer un vicariat (Diocésain et SuperAdmin)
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
        required: ['nom', 'abreviation', 'aumonier'],
        properties: {
          nom: { type: 'string' },
          abreviation: { type: 'string', maxLength: 5 },
          aumonier: { type: 'string' }
        }
      }
    }
  }, VicariatController.create as any);

  // Lister les vicariats
  fastify.get('/', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          search: { type: 'string' },
          sortBy: { type: 'string' },
          sortOrder: { type: 'string', enum: ['asc', 'desc'] }
        }
      }
    }
  }, VicariatController.findAll as any);

  // Obtenir un vicariat
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, VicariatController.findOne as any);

  // Mettre à jour un vicariat (Diocésain et SuperAdmin)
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
  }, VicariatController.update as any);

  // Supprimer un vicariat (Diocésain et SuperAdmin)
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
  }, VicariatController.delete as any);

  // Obtenir les statistiques d'un vicariat
  fastify.get('/:id/statistics', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, VicariatController.getStatistics as any);
};

export default vicariatRoutes;