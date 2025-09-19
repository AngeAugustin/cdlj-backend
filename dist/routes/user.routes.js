"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const constants_1 = require("../config/constants");
const userRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Récupérer les options pour la création d'utilisateur (vicariats et paroisses)
    fastify.get('/creation-options', {
    // Accessible à tous les rôles authentifiés (pas de restriction de rôle)
    }, user_controller_1.UserController.getCreationOptions);
    // Créer un utilisateur (SuperAdmin, Diocésain)
    fastify.post('/', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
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
                            enum: Object.values(constants_1.ROLES)
                        },
                        minItems: 1,
                        maxItems: 3
                    },
                    vicariatId: { type: 'string' },
                    paroisseId: { type: 'string' }
                }
            }
        }
    }, user_controller_1.UserController.create);
    // Lister les utilisateurs (SuperAdmin, Diocésain)
    fastify.get('/', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    page: { type: 'integer', minimum: 1 },
                    limit: { type: 'integer', minimum: 1, maximum: 100 },
                    search: { type: 'string' },
                    sortBy: { type: 'string' },
                    sortOrder: { type: 'string', enum: ['asc', 'desc'] },
                    role: { type: 'string', enum: Object.values(constants_1.ROLES) }
                }
            }
        }
    }, user_controller_1.UserController.findAll);
    // Obtenir un utilisateur (SuperAdmin, Diocésain)
    fastify.get('/:id', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, user_controller_1.UserController.findOne);
    // Mettre à jour un utilisateur (SuperAdmin, Diocésain)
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
                    prenom: { type: 'string' },
                    email: { type: 'string', format: 'email' },
                    telephone: { type: 'string' },
                    adresse: { type: 'string', nullable: true },
                    roles: {
                        type: 'array',
                        items: {
                            type: 'string',
                            enum: Object.values(constants_1.ROLES)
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
    }, user_controller_1.UserController.update);
    // Supprimer un utilisateur (SuperAdmin uniquement)
    fastify.delete('/:id', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN)],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, user_controller_1.UserController.delete);
    // Activer/Désactiver un utilisateur (SuperAdmin, Diocésain)
    fastify.patch('/:id/toggle-status', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, user_controller_1.UserController.toggleStatus);
};
exports.default = userRoutes;
