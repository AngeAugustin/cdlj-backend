"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const dashboard_controller_1 = require("../controllers/dashboard.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const constants_1 = require("../config/constants");
const dashboardRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Dashboard principal (redirige selon le rôle)
    fastify.get('/', dashboard_controller_1.DashboardController.getDashboard);
    // Dashboards spécifiques par rôle
    fastify.get('/superadmin', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN)]
    }, dashboard_controller_1.DashboardController.getSuperAdminDashboard);
    fastify.get('/diocesain', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.DIOCESAIN)]
    }, dashboard_controller_1.DashboardController.getDiocesainDashboard);
    fastify.get('/vicarial', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.VICARIAL)]
    }, dashboard_controller_1.DashboardController.getVicarialDashboard);
    fastify.get('/paroissial', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.PAROISSIAL)]
    }, dashboard_controller_1.DashboardController.getParoissialDashboard);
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
    }, dashboard_controller_1.DashboardController.getNotifications);
    fastify.patch('/notifications/:id/read', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, dashboard_controller_1.DashboardController.markNotificationAsRead);
    fastify.patch('/notifications/read-all', dashboard_controller_1.DashboardController.markAllNotificationsAsRead);
};
exports.default = dashboardRoutes;
