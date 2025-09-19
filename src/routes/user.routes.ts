// src/routes/user.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { UserController } from '../controllers/user.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { ROLES } from '../config/constants';

const userRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
  // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
  fastify.addHook('onRequest', requireAuth as any);

  // Récupérer les options pour la création d'utilisateur (vicariats et paroisses)
  fastify.get('/creation-options', {
    // Accessible à tous les rôles authentifiés (pas de restriction de rôle)
  }, UserController.getCreationOptions as any);

  // Créer un utilisateur (SuperAdmin, Diocésain)
  fastify.post('/', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      body: {
        type: 'object',
        required: ['nom', 'prenom', 'email', 'password', 'telephone', 'roles', 'vicariatId', 'paroisseId'],
        properties: {
          nom: { type: 'string' },
          prenom: { type: 'string' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          telephone: { type: 'string' },
          adresse: { type: 'string', nullable: true },
          roles: { 
            type: 'array', 
            items: { 
              type: 'string',
              enum: Object.values(ROLES)
            },
            minItems: 1,
            maxItems: 3
          },
          vicariatId: { type: 'string' },
          paroisseId: { type: 'string' }
        }
      }
    }
  }, UserController.create as any);

  // Lister les utilisateurs (SuperAdmin, Diocésain)
  fastify.get('/', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          search: { type: 'string' },
          sortBy: { type: 'string' },
          sortOrder: { type: 'string', enum: ['asc', 'desc'] },
          role: { type: 'string', enum: Object.values(ROLES) }
        }
      }
    }
  }, UserController.findAll as any);

  // Obtenir un utilisateur (SuperAdmin, Diocésain)
  fastify.get('/:id', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, UserController.findOne as any);

  // Mettre à jour un utilisateur (SuperAdmin, Diocésain)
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
          prenom: { type: 'string' },
          email: { type: 'string', format: 'email' },
          telephone: { type: 'string' },
          adresse: { type: 'string', nullable: true },
          roles: { 
            type: 'array', 
            items: { 
              type: 'string',
              enum: Object.values(ROLES)
            },
            minItems: 1,
            maxItems: 3
          },
          vicariatId: { type: 'string', nullable: true },
          paroisseId: { type: 'string', nullable: true },
          isActive: { type: 'boolean' }
        }
      }
    }
  }, UserController.update as any);

  // Supprimer un utilisateur (SuperAdmin uniquement)
  fastify.delete('/:id', {
    preHandler: [requireRole(ROLES.SUPERADMIN) as any],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, UserController.delete as any);

  // Activer/Désactiver un utilisateur (SuperAdmin, Diocésain)
  fastify.patch('/:id/toggle-status', {
    preHandler: [requireRole(ROLES.SUPERADMIN, ROLES.DIOCESAIN) as any],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, UserController.toggleStatus as any);
};

export default userRoutes;