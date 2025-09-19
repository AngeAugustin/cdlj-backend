// src/routes/assemblee.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality

import { FastifyPluginAsync } from 'fastify';
import { AssembleeController } from '../controllers/assemblee.controller';
import { requireAuth, requireRole, requirePermission } from '../middlewares/auth.middleware';
import { handleFileUpload } from '../middlewares/upload.middleware';
import { ROLES, PERMISSIONS, UPLOAD_PATHS, FILE_SIZE_LIMITS, ALLOWED_FILE_TYPES } from '../config/constants';

const assembleeRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // @ts-ignore - Type compatibility issue between Fastify and custom middleware
  fastify.addHook('onRequest', requireAuth);

  // Créer une assemblée générale (Diocésain et SuperAdmin)
  fastify.post('/', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'date', 'lieu'],
        properties: {
          nom: { type: 'string' },
          date: { type: 'string', format: 'date-time' },
          lieu: { type: 'string' }
        }
      }
    }
  }, AssembleeController.create as any);

  // Lister les assemblées générales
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
  }, AssembleeController.findAll as any);

  // Obtenir une assemblée générale
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, AssembleeController.findOne as any);

  // Mettre à jour une assemblée générale (Diocésain et SuperAdmin)
  fastify.put('/:id', {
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
        properties: {
          nom: { type: 'string' },
          date: { type: 'string', format: 'date-time' },
          lieu: { type: 'string' }
        }
      }
    }
  }, AssembleeController.update as any);

  // Mettre à jour le statut d'une assemblée générale (Diocésain et SuperAdmin)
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
  }, AssembleeController.updateStatus as any);

  // Supprimer une assemblée générale (Diocésain et SuperAdmin)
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
  }, AssembleeController.delete as any);

  // Soumettre un rapport (Vicarial)
  fastify.post('/rapport', {
    preHandler: [
      requirePermission(PERMISSIONS.UPLOAD_RAPPORT) as any,
      handleFileUpload({
        fieldName: 'fichier',
        maxFileSize: FILE_SIZE_LIMITS.REPORT,
        allowedTypes: [...ALLOWED_FILE_TYPES.DOCUMENTS] as string[],
        uploadPath: UPLOAD_PATHS.REPORTS
      }) as any
    ],
    schema: {
      body: {
        type: 'object',
        required: ['assembleegeneraleId'],
        properties: {
          assembleegeneraleId: { type: 'string' }
        }
      }
    }
  }, AssembleeController.uploadRapport as any);

  // Obtenir tous les rapports d'une assemblée
  fastify.get('/:id/rapports', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, AssembleeController.getAllRapports as any);

  // Télécharger un rapport
  fastify.get('/:id/rapports/:rapportId/download', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          rapportId: { type: 'string' }
        }
      }
    }
  }, AssembleeController.downloadRapport as any);
};

export default assembleeRoutes;