"use strict";
// src/routes/activite.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality
Object.defineProperty(exports, "__esModule", { value: true });
const activite_controller_1 = require("../controllers/activite.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const constants_1 = require("../config/constants");
const activiteRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // @ts-ignore - Type compatibility issue between Fastify and custom middleware
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer une activité (Diocésain et SuperAdmin)
    fastify.post('/', {
        preHandler: [
            (0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'image',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.ACTIVITY_IMAGE,
                allowedTypes: [...constants_1.ALLOWED_FILE_TYPES.IMAGES],
                uploadPath: constants_1.UPLOAD_PATHS.ACTIVITIES
            })
        ],
        schema: {
            body: {
                type: 'object',
                required: ['nom', 'dateDebut', 'dateFin', 'lieu', 'montant', 'delaiPaiement'],
                properties: {
                    nom: { type: 'string' },
                    dateDebut: { type: 'string', format: 'date-time' },
                    dateFin: { type: 'string', format: 'date-time' },
                    lieu: { type: 'string' },
                    montant: { type: 'number', minimum: 0 },
                    delaiPaiement: { type: 'string', format: 'date-time' }
                }
            }
        }
    }, activite_controller_1.ActiviteController.create);
    // Lister les activités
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
                    statut: { type: 'string', enum: ['EN_COURS', 'TERMINE'] }
                }
            }
        }
    }, activite_controller_1.ActiviteController.findAll);
    // Obtenir une activité
    fastify.get('/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, activite_controller_1.ActiviteController.findOne);
    // Mettre à jour une activité (Diocésain et SuperAdmin)
    fastify.put('/:id', {
        preHandler: [
            (0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'image',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.ACTIVITY_IMAGE,
                allowedTypes: [...constants_1.ALLOWED_FILE_TYPES.IMAGES],
                uploadPath: constants_1.UPLOAD_PATHS.ACTIVITIES
            })
        ],
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, activite_controller_1.ActiviteController.update);
    // Mettre à jour le statut d'une activité (Diocésain et SuperAdmin)
    fastify.patch('/:id/status', {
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
                required: ['statut'],
                properties: {
                    statut: { type: 'string', enum: ['EN_COURS', 'TERMINE'] }
                }
            }
        }
    }, activite_controller_1.ActiviteController.updateStatus);
    // Supprimer une activité (Diocésain et SuperAdmin)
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
    }, activite_controller_1.ActiviteController.delete);
    // Ajouter des participants à une activité (Paroissial)
    fastify.post('/participants', {
        preHandler: [(0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.MANAGE_PARTICIPATION)],
        schema: {
            body: {
                type: 'object',
                required: ['activiteId', 'lecteurIds'],
                properties: {
                    activiteId: { type: 'string' },
                    lecteurIds: {
                        type: 'array',
                        items: { type: 'string' },
                        minItems: 1
                    }
                }
            }
        }
    }, activite_controller_1.ActiviteController.addParticipants);
    // Obtenir les participants d'une activité
    fastify.get('/:id/participants', {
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
                    statut: { type: 'string', enum: ['PAYE', 'EN_ATTENTE', 'ANNULE'] }
                }
            }
        }
    }, activite_controller_1.ActiviteController.getParticipants);
    // Obtenir les non-participants d'une activité
    fastify.get('/:id/non-participants', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, activite_controller_1.ActiviteController.getNonParticipants);
};
exports.default = activiteRoutes;
