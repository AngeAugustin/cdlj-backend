// src/routes/evaluation.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { EvaluationController } from '../controllers/evaluation.controller';
import { requireAuth, requireRole, requirePermission } from '../middlewares/auth.middleware';
import { ROLES, PERMISSIONS } from '../config/constants';

const evaluationRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Créer une évaluation (Diocésain et SuperAdmin)
  fastify.post('/', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'gradeId', 'activiteId'],
        properties: {
          nom: { type: 'string' },
          gradeId: { type: 'string' },
          activiteId: { type: 'string' }
        }
      }
    }
  }, EvaluationController.create as any);

  // Lister les évaluations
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
          gradeId: { type: 'string' },
          activiteId: { type: 'string' }
        }
      }
    }
  }, EvaluationController.findAll as any);

  // Obtenir une évaluation
  fastify.get('/:id', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, EvaluationController.findOne as any);

  // Mettre à jour une évaluation (Diocésain et SuperAdmin)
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
          gradeId: { type: 'string' },
          activiteId: { type: 'string' }
        }
      }
    }
  }, EvaluationController.update as any);

  // Supprimer une évaluation (Diocésain et SuperAdmin)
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
  }, EvaluationController.delete as any);

  // Valider un résultat d'évaluation (Diocésain et SuperAdmin)
  fastify.post('/validate', {
    preHandler: [requirePermission(PERMISSIONS.VALIDATE_EVALUATION) as any],
    schema: {
      body: {
        type: 'object',
        required: ['evaluationResultId', 'note'],
        properties: {
          evaluationResultId: { type: 'string' },
          note: { type: 'number', minimum: 0, maximum: 20 }
        }
      }
    }
  }, EvaluationController.validateResult as any);

  // Obtenir les résultats d'une évaluation
  fastify.get('/:id/results', {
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
          vicariatId: { type: 'string' },
          paroisseId: { type: 'string' },
          validated: { type: 'boolean' }
        }
      }
    }
  }, EvaluationController.getResults as any);
};

export default evaluationRoutes;