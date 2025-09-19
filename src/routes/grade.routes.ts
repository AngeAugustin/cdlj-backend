// src/routes/grade.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { GradeController } from '../controllers/grade.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { ROLES } from '../config/constants';

const gradeRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Créer un grade (Diocésain et SuperAdmin)
  fastify.post('/', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'niveau', 'abreviation'],
        properties: {
          nom: { type: 'string' },
          niveau: { type: 'integer', minimum: 1 },
          abreviation: { type: 'string', maxLength: 5 }
        }
      }
    }
  }, GradeController.create as any);

  // Lister les grades
  fastify.get('/', GradeController.findAll as any);

  // Obtenir un grade
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, GradeController.findOne as any);

  // Mettre à jour un grade (Diocésain et SuperAdmin)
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
          niveau: { type: 'integer', minimum: 1 },
          abreviation: { type: 'string', maxLength: 5 }
        }
      }
    }
  }, GradeController.update as any);

  // Supprimer un grade (Diocésain et SuperAdmin)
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
  }, GradeController.delete as any);

  // Obtenir les statistiques d'un grade
  fastify.get('/:id/statistics', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, GradeController.getStatistics as any);
};

export default gradeRoutes;