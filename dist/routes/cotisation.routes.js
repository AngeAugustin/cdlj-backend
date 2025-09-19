"use strict";
// src/routes/cotisation.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality
Object.defineProperty(exports, "__esModule", { value: true });
const cotisation_controller_1 = require("../controllers/cotisation.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const constants_1 = require("../config/constants");
const cotisationRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // @ts-ignore - Type compatibility issue between Fastify and custom middleware
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer une cotisation (Vicarial uniquement)
    fastify.post('/', {
        preHandler: [(0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.CREATE_COTISATION)],
        schema: {
            body: {
                type: 'object',
                required: ['montant', 'moisDebut', 'moisFin'],
                properties: {
                    montant: { type: 'number', minimum: 0 },
                    moisDebut: { type: 'string', format: 'date' },
                    moisFin: { type: 'string', format: 'date' }
                }
            }
        }
    }, cotisation_controller_1.CotisationController.create);
    // Lister les cotisations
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
                    vicariatId: { type: 'string' }
                }
            }
        }
    }, cotisation_controller_1.CotisationController.findAll);
    // Obtenir les statistiques des cotisations
    fastify.get('/statistics', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    year: { type: 'integer', minimum: 2000, maximum: 2100 },
                    vicariatId: { type: 'string' }
                }
            }
        }
    }, cotisation_controller_1.CotisationController.getStatistics);
    // Obtenir une cotisation
    fastify.get('/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, cotisation_controller_1.CotisationController.findOne);
    // Obtenir les cotisations d'un vicariat
    fastify.get('/vicariat/:vicariatId', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    vicariatId: { type: 'string' }
                }
            }
        }
    }, async (request, reply) => {
        // Rediriger vers findAll avec le vicariatId dans la query
        const newRequest = {
            ...request,
            Querystring: {
                ...request.query,
                vicariatId: request.params.vicariatId
            }
        };
        return cotisation_controller_1.CotisationController.findAll(newRequest, reply);
    });
};
exports.default = cotisationRoutes;
