// src/routes/index.ts
import { FastifyPluginAsync } from 'fastify';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import lecteurRoutes from './lecteur.routes';
import paroisseRoutes from './paroisse.routes';
import vicariatRoutes from './vicariat.routes';
import activiteRoutes from './activite.routes';
import assembleeRoutes from './assemblee.routes';
import cotisationRoutes from './cotisation.routes';
import gradeRoutes from './grade.routes';
import evaluationRoutes from './evaluation.routes';
import dashboardRoutes from './dashboard.routes';

const routes: FastifyPluginAsync = async (fastify) => {
  // Route de test
  fastify.get('/', async (request, reply) => {
    return { 
      message: 'API CDLJ WebApp',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    };
  });

  // Enregistrement des routes
  fastify.register(authRoutes, { prefix: '/auth' });
  fastify.register(userRoutes, { prefix: '/users' });
  fastify.register(lecteurRoutes, { prefix: '/lecteurs' });
  fastify.register(paroisseRoutes, { prefix: '/paroisses' });
  fastify.register(vicariatRoutes, { prefix: '/vicariats' });
  fastify.register(activiteRoutes, { prefix: '/activites' });
  fastify.register(assembleeRoutes, { prefix: '/assemblees' });
  fastify.register(cotisationRoutes, { prefix: '/cotisations' });
  fastify.register(gradeRoutes, { prefix: '/grades' });
  fastify.register(evaluationRoutes, { prefix: '/evaluations' });
  fastify.register(dashboardRoutes, { prefix: '/dashboard' });
};

export default routes;