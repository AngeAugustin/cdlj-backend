// src/routes/dashboard.routes.ts
import { FastifyPluginAsync } from 'fastify';
import { DashboardController } from '../controllers/dashboard.controller';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { ROLES } from '../config/constants';

const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  // Toutes les routes nécessitent une authentification
  fastify.addHook('onRequest', requireAuth as any);

  // Dashboard principal (redirige selon le rôle)
  fastify.get('/', DashboardController.getDashboard as any);

  // Dashboards spécifiques par rôle
  fastify.get('/superadmin', {
    preHandler: [requireRole(ROLES.SUPERADMIN) as any]
  }, DashboardController.getSuperAdminDashboard as any);

  fastify.get('/diocesain', {
    preHandler: [requireRole(ROLES.DIOCESAIN) as any]
  }, DashboardController.getDiocesainDashboard as any);

  fastify.get('/vicarial', {
    preHandler: [requireRole(ROLES.VICARIAL) as any]
  }, DashboardController.getVicarialDashboard as any);

  fastify.get('/paroissial', {
    preHandler: [requireRole(ROLES.PAROISSIAL) as any]
  }, DashboardController.getParoissialDashboard as any);

  // Notifications
  fastify.get('/notifications', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: 50 },
          unreadOnly: { type: 'boolean' }
        }
      }
    }
  }, DashboardController.getNotifications as any);

  fastify.patch('/notifications/:id/read', {
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, DashboardController.markNotificationAsRead as any);

  fastify.patch('/notifications/read-all', DashboardController.markAllNotificationsAsRead as any);
};

export default dashboardRoutes;