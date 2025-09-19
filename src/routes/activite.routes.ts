// src/routes/activite.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality

import { FastifyPluginAsync } from 'fastify';
import { ActiviteController } from '../controllers/activite.controller';
import { requireAuth, requireRole, requirePermission } from '../middlewares/auth.middleware';
import { handleFileUpload } from '../middlewares/upload.middleware';
import { ROLES, PERMISSIONS, UPLOAD_PATHS, FILE_SIZE_LIMITS, ALLOWED_FILE_TYPES } from '../config/constants';

const activiteRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // @ts-ignore - Type compatibility issue between Fastify and custom middleware
  fastify.addHook('onRequest', requireAuth);

  // Créer une activité (Diocésain et SuperAdmin)
  fastify.post('/', {
    preHandler: [
      requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any,
      handleFileUpload({
        fieldName: 'image',
        maxFileSize: FILE_SIZE_LIMITS.ACTIVITY_IMAGE,
        allowedTypes: [...ALLOWED_FILE_TYPES.IMAGES] as string[],
        uploadPath: UPLOAD_PATHS.ACTIVITIES
      }) as any
    ],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'dateDebut', 'dateFin', 'lieu', 'montant', 'delaiPaiement'],
        properties: {
          nom: { type: 'string' },
          dateDebut: { type: 'string', format: 'date-time' },
          dateFin: { type: 'string', format: 'date-time' },
          lieu: { type: 'string' },
          montant: { type: 'number', minimum: 0 },
          delaiPaiement: { type: 'string', format: 'date-time' }
        }
      }
    }
  }, ActiviteController.create as any);

  // Lister les activités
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
          statut: { type: 'string', enum: ['EN_COURS', 'TERMINE'] }
        }
      }
    }
  }, ActiviteController.findAll as any);

  // Obtenir une activité
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ActiviteController.findOne as any);

  // Mettre à jour une activité (Diocésain et SuperAdmin)
  fastify.put('/:id', {
    preHandler: [
      requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any,
      handleFileUpload({
        fieldName: 'image',
        maxFileSize: FILE_SIZE_LIMITS.ACTIVITY_IMAGE,
        allowedTypes: [...ALLOWED_FILE_TYPES.IMAGES] as string[],
        uploadPath: UPLOAD_PATHS.ACTIVITIES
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
  }, ActiviteController.update as any);

  // Mettre à jour le statut d'une activité (Diocésain et SuperAdmin)
  fastify.patch('/:id/status', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      },
      body: {
        type: 'object',
        required: ['statut'],
        properties: {
          statut: { type: 'string', enum: ['EN_COURS', 'TERMINE'] }
        }
      }
    }
  }, ActiviteController.updateStatus as any);

  // Supprimer une activité (Diocésain et SuperAdmin)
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
  }, ActiviteController.delete as any);

  // Ajouter des participants à une activité (Paroissial)
  fastify.post('/participants', {
    preHandler: [requirePermission(PERMISSIONS.MANAGE_PARTICIPATION) as any],
    schema: {
      body: {
        type: 'object',
        required: ['activiteId', 'lecteurIds'],
        properties: {
          activiteId: { type: 'string' },
          lecteurIds: {
            type: 'array',
            items: { type: 'string' },
            minItems: 1
          }
        }
      }
    }
  }, ActiviteController.addParticipants as any);

  // Obtenir les participants d'une activité
  fastify.get('/:id/participants', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      },
      querystring: {
        type: 'object',
        properties: {
          statut: { type: 'string', enum: ['PAYE', 'EN_ATTENTE', 'ANNULE'] }
        }
      }
    }
  }, ActiviteController.getParticipants as any);

  // Obtenir les non-participants d'une activité
  fastify.get('/:id/non-participants', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, ActiviteController.getNonParticipants as any);
};

export default activiteRoutes;