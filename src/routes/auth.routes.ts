// src/routes/auth.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { AuthController } from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // Routes publiques
  fastify.post('/login', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    nom: { type: 'string' },
                    prenom: { type: 'string' },
                    email: { type: 'string' },
                    roles: { type: 'array', items: { type: 'string' } },
                    vicariatId: { type: 'string', nullable: true },
                    paroisseId: { type: 'string', nullable: true }
                  }
                },
                token: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, AuthController.login as any);

  // Routes protégées
  fastify.register(async function protectedRoutes(fastify) {
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', requireAuth as any);

    fastify.post('/logout', AuthController.logout as any);
    fastify.get('/me', AuthController.me as any);
    
    fastify.put('/change-password', {
      schema: {
        body: {
          type: 'object',
          required: ['oldPassword', 'newPassword'],
          properties: {
            oldPassword: { type: 'string' },
            newPassword: { type: 'string', minLength: 6 }
          }
        }
      }
    }, AuthController.changePassword as any);
  });
};

export default authRoutes;