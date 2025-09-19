"use strict";
// src/routes/assemblee.routes.ts
// Note: TypeScript errors related to Fastify/middleware compatibility are expected
// These are type system limitations and don't affect runtime functionality
Object.defineProperty(exports, "__esModule", { value: true });
const assemblee_controller_1 = require("../controllers/assemblee.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const constants_1 = require("../config/constants");
const assembleeRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // @ts-ignore - Type compatibility issue between Fastify and custom middleware
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer une assemblée générale (Diocésain et SuperAdmin)
    fastify.post('/', {
        preHandler: [(0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN)],
        schema: {
            body: {
                type: 'object',
                required: ['nom', 'date', 'lieu'],
                properties: {
                    nom: { type: 'string' },
                    date: { type: 'string', format: 'date-time' },
                    lieu: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.create);
    // Lister les assemblées générales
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
    }, assemblee_controller_1.AssembleeController.findAll);
    // Obtenir une assemblée générale
    fastify.get('/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.findOne);
    // Mettre à jour une assemblée générale (Diocésain et SuperAdmin)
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
                    date: { type: 'string', format: 'date-time' },
                    lieu: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.update);
    // Mettre à jour le statut d'une assemblée générale (Diocésain et SuperAdmin)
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
    }, assemblee_controller_1.AssembleeController.updateStatus);
    // Supprimer une assemblée générale (Diocésain et SuperAdmin)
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
    }, assemblee_controller_1.AssembleeController.delete);
    // Soumettre un rapport (Vicarial)
    fastify.post('/rapport', {
        preHandler: [
            (0, auth_middleware_1.requirePermission)(constants_1.PERMISSIONS.UPLOAD_RAPPORT),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'fichier',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.REPORT,
                allowedTypes: [...constants_1.ALLOWED_FILE_TYPES.DOCUMENTS],
                uploadPath: constants_1.UPLOAD_PATHS.REPORTS
            })
        ],
        schema: {
            body: {
                type: 'object',
                required: ['assembleegeneraleId'],
                properties: {
                    assembleegeneraleId: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.uploadRapport);
    // Obtenir tous les rapports d'une assemblée
    fastify.get('/:id/rapports', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.getAllRapports);
    // Télécharger un rapport
    fastify.get('/:id/rapports/:rapportId/download', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' },
                    rapportId: { type: 'string' }
                }
            }
        }
    }, assemblee_controller_1.AssembleeController.downloadRapport);
};
exports.default = assembleeRoutes;
