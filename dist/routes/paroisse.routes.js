"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const paroisse_controller_1 = require("../controllers/paroisse.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const constants_1 = require("../config/constants");
const paroisseRoutes = async (fastify) => {
    // Toutes les routes nécessitent une authentification
    // Note: TypeScript a des difficultés avec les types d'authentification personnalisés
    // @ts-ignore - Contournement temporaire pour la compatibilité des types Fastify
    fastify.addHook('onRequest', auth_middleware_1.requireAuth);
    // Créer une paroisse (Diocésain et SuperAdmin)
    fastify.post('/', {
        preHandler: [
            (0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'logo',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.LOGO,
                allowedTypes: [...constants_1.ALLOWED_FILE_TYPES.IMAGES],
                uploadPath: constants_1.UPLOAD_PATHS.LOGOS
            })
        ],
        schema: {
            body: {
                type: 'object',
                required: ['nom', 'cure', 'vicariatId'],
                properties: {
                    nom: { type: 'string' },
                    cure: { type: 'string' },
                    vicariatId: { type: 'string' }
                }
            }
        }
    }, paroisse_controller_1.ParoisseController.create);
    // Lister les paroisses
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
    }, paroisse_controller_1.ParoisseController.findAll);
    // Obtenir une paroisse
    fastify.get('/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, paroisse_controller_1.ParoisseController.findOne);
    // Mettre à jour une paroisse (Diocésain et SuperAdmin)
    fastify.put('/:id', {
        preHandler: [
            (0, auth_middleware_1.requireRole)(constants_1.ROLES.SUPERADMIN, constants_1.ROLES.DIOCESAIN),
            (0, upload_middleware_1.handleFileUpload)({
                fieldName: 'logo',
                maxFileSize: constants_1.FILE_SIZE_LIMITS.LOGO,
                allowedTypes: [...constants_1.ALLOWED_FILE_TYPES.IMAGES],
                uploadPath: constants_1.UPLOAD_PATHS.LOGOS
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
    }, paroisse_controller_1.ParoisseController.update);
    // Supprimer une paroisse (Diocésain et SuperAdmin)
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
    }, paroisse_controller_1.ParoisseController.delete);
    // Obtenir les statistiques d'une paroisse
    fastify.get('/:id/statistics', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: { type: 'string' }
                }
            }
        }
    }, paroisse_controller_1.ParoisseController.getStatistics);
};
exports.default = paroisseRoutes;
