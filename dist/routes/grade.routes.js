"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const grade_controller_1 = require("../controllers/grade.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const constants_1 = require("../config/constants");
const gradeRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer un grade (Diocésain et SuperAdmin)
    fastify.post('/', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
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
    }, grade_controller_1.GradeController.create);
    // Lister les grades
    fastify.get('/', grade_controller_1.GradeController.findAll);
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
    }, grade_controller_1.GradeController.findOne);
    // Mettre à jour un grade (Diocésain et SuperAdmin)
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
                    niveau: { type: 'integer', minimum: 1 },
                    abreviation: { type: 'string', maxLength: 5 }
                }
            }
        }
    }, grade_controller_1.GradeController.update);
    // Supprimer un grade (Diocésain et SuperAdmin)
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
    }, grade_controller_1.GradeController.delete);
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
    }, grade_controller_1.GradeController.getStatistics);
};
exports.default = gradeRoutes;
