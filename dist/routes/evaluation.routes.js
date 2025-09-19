"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const evaluation_controller_1 = require("../controllers/evaluation.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const constants_1 = require("../config/constants");
const evaluationRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer une évaluation (Diocésain et SuperAdmin)
    fastify.post('/', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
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
    }, evaluation_controller_1.EvaluationController.create);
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
    }, evaluation_controller_1.EvaluationController.findAll);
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
    }, evaluation_controller_1.EvaluationController.findOne);
    // Mettre à jour une évaluation (Diocésain et SuperAdmin)
    fastify.put('/:id', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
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
    }, evaluation_controller_1.EvaluationController.update);
    // Supprimer une évaluation (Diocésain et SuperAdmin)
    fastify.delete('/:id', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, evaluation_controller_1.EvaluationController.delete);
    // Valider un résultat d'évaluation (Diocésain et SuperAdmin)
    fastify.post('/validate', {
        preHandler: [(0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.VALIDATE_EVALUATION)],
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
    }, evaluation_controller_1.EvaluationController.validateResult);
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
    }, evaluation_controller_1.EvaluationController.getResults);
};
exports.default = evaluationRoutes;
