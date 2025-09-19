"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const authRoutes = async (fastify) => {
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
    }, auth_controller_1.AuthController.login);
    // Routes protégées
    fastify.register(async function protectedRoutes(fastify) {
        // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
        // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
        fastify.addHook('onRequest', auth_middleware_1.requireAuth);
        fastify.post('/logout', auth_controller_1.AuthController.logout);
        fastify.get('/me', auth_controller_1.AuthController.me);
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
        }, auth_controller_1.AuthController.changePassword);
    });
};
exports.default = authRoutes;
