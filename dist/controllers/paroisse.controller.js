"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParoisseController = void 0;
const constants_1 = require("../config/constants");
const helpers_1 = require("../utils/helpers");
const path_1 = __importDefault(require("path"));
class ParoisseController {
    static async create(request, reply) {
        try {
            const { nom, cure, vicariatId, logo } = request.body;
            // Vérifier que le vicariat existe
            const vicariat = await request.server.prisma.vicariat.findUnique({
                where: { id: vicariatId }
            });
            if (!vicariat) {
                return reply.code(400).send({
                    success: false,
                    error: 'Vicariat non trouvé'
                });
            }
            // Vérifier l'unicité du nom dans le vicariat
            const existing = await request.server.prisma.paroisse.findFirst({
                where: {
                    nom,
                    vicariatId
                }
            });
            if (existing) {
                return reply.code(400).send({
                    success: false,
                    error: 'Une paroisse avec ce nom existe déjà dans ce vicariat'
                });
            }
            // Préparer les données pour la création
            // S'assurer que logo est soit une chaîne, soit null/undefined
            const logoPath = typeof logo === 'string' && logo.trim() !== '' ? logo : null;
            // Créer la paroisse
            const paroisse = await request.server.prisma.paroisse.create({
                data: {
                    nom,
                    cure,
                    vicariatId,
                    logo: logoPath
                },
                include: {
                    vicariat: true
                }
            });
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: request.user.id,
                    titre: 'Nouvelle paroisse créée',
                    message: `La paroisse ${paroisse.nom} a été créée dans le vicariat ${vicariat.nom}`,
                    type: 'PAROISSE'
                }
            });
            return reply.code(201).send({
                success: true,
                data: paroisse
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création de la paroisse'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const { page = 1, limit = 10, search, sortBy = 'nom', sortOrder = 'asc', vicariatId } = request.query;
            const skip = (page - 1) * limit;
            // Construire les conditions de recherche
            const where = {};
            if (search) {
                where.OR = [
                    { nom: { contains: search } },
                    { cure: { contains: search } }
                ];
            }
            // Filtrer par vicariat si spécifié
            if (vicariatId) {
                where.vicariatId = vicariatId;
            }
            // Si l'utilisateur est VICARIAL, filtrer seulement ses paroisses
            if (request.user.roles.includes('VICARIAL')) {
                where.vicariatId = request.user.vicariatId;
            }
            // Si l'utilisateur est PAROISSIAL, filtrer seulement sa paroisse
            if (request.user.roles.includes('PAROISSIAL')) {
                where.id = request.user.paroisseId;
            }
            // Récupérer les paroisses
            const [paroisses, total] = await Promise.all([
                request.server.prisma.paroisse.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        vicariat: true,
                        _count: {
                            select: {
                                lecteurs: true,
                                users: true
                            }
                        }
                    }
                }),
                request.server.prisma.paroisse.count({ where })
            ]);
            return reply.send({
                success: true,
                data: {
                    data: paroisses,
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des paroisses'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.params;
            // Vérifier l'accès
            if (request.user.roles.includes('PAROISSIAL') &&
                request.user.paroisseId !== id) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const paroisse = await request.server.prisma.paroisse.findUnique({
                where: { id },
                include: {
                    vicariat: true,
                    lecteurs: {
                        include: {
                            grade: true
                        },
                        orderBy: { nom: 'asc' }
                    },
                    users: {
                        include: {
                            userRoles: true
                        }
                    },
                    _count: {
                        select: {
                            lecteurs: true,
                            users: true
                        }
                    }
                }
            });
            if (!paroisse) {
                return reply.code(404).send({
                    success: false,
                    error: 'Paroisse non trouvée'
                });
            }
            // Vérifier l'accès pour les VICARIAL
            if (request.user.roles.includes('VICARIAL') &&
                paroisse.vicariatId !== request.user.vicariatId) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            // Formater les utilisateurs
            const formattedUsers = paroisse.users.map((user) => {
                const roles = user.userRoles.map((ur) => ur.role);
                const { userRoles, ...userData } = user;
                return { ...userData, roles };
            });
            return reply.send({
                success: true,
                data: {
                    ...paroisse,
                    users: formattedUsers
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération de la paroisse'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.params;
            const { logo, ...otherUpdateData } = request.body;
            // Vérifier que la paroisse existe
            const existingParoisse = await request.server.prisma.paroisse.findUnique({
                where: { id }
            });
            if (!existingParoisse) {
                return reply.code(404).send({
                    success: false,
                    error: 'Paroisse non trouvée'
                });
            }
            // Si modification du nom ou du vicariat, vérifier l'unicité
            if (otherUpdateData.nom || otherUpdateData.vicariatId) {
                const vicariatId = otherUpdateData.vicariatId || existingParoisse.vicariatId;
                const nom = otherUpdateData.nom || existingParoisse.nom;
                const duplicate = await request.server.prisma.paroisse.findFirst({
                    where: {
                        AND: [
                            { id: { not: id } },
                            { nom },
                            { vicariatId }
                        ]
                    }
                });
                if (duplicate) {
                    return reply.code(400).send({
                        success: false,
                        error: 'Une paroisse avec ce nom existe déjà dans ce vicariat'
                    });
                }
            }
            // Préparer les données de mise à jour
            const updateData = { ...otherUpdateData };
            // Gérer le logo - s'assurer qu'il est soit une chaîne valide, soit ignoré
            if (logo !== undefined) {
                if (typeof logo === 'string' && logo.trim() !== '') {
                    // Si un nouveau logo est uploadé, supprimer l'ancien
                    if (existingParoisse.logo) {
                        const oldLogoPath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.LOGOS, existingParoisse.logo);
                        await (0, helpers_1.deleteFile)(oldLogoPath);
                    }
                    updateData.logo = logo;
                }
                else if (logo === null || logo === '') {
                    // Si le logo est explicitement supprimé
                    if (existingParoisse.logo) {
                        const oldLogoPath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.LOGOS, existingParoisse.logo);
                        await (0, helpers_1.deleteFile)(oldLogoPath);
                    }
                    updateData.logo = null;
                }
                // Si logo est un objet vide ou invalide, on l'ignore (ne pas l'inclure dans updateData)
            }
            // Mettre à jour la paroisse
            const updatedParoisse = await request.server.prisma.paroisse.update({
                where: { id },
                data: updateData,
                include: {
                    vicariat: true
                }
            });
            return reply.send({
                success: true,
                data: updatedParoisse
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour de la paroisse'
            });
        }
    }
    static async delete(request, reply) {
        try {
            const { id } = request.params;
            const paroisse = await request.server.prisma.paroisse.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: {
                            lecteurs: true,
                            users: true
                        }
                    }
                }
            });
            if (!paroisse) {
                return reply.code(404).send({
                    success: false,
                    error: 'Paroisse non trouvée'
                });
            }
            // Vérifier qu'il n'y a pas de données liées
            if (paroisse._count.lecteurs > 0 || paroisse._count.users > 0) {
                return reply.code(400).send({
                    success: false,
                    error: 'Impossible de supprimer cette paroisse car elle contient des données liées'
                });
            }
            // Supprimer le logo si il existe
            if (paroisse.logo) {
                const logoPath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.LOGOS, paroisse.logo);
                await (0, helpers_1.deleteFile)(logoPath);
            }
            // Supprimer la paroisse
            await request.server.prisma.paroisse.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Paroisse supprimée avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression de la paroisse'
            });
        }
    }
    static async getStatistics(request, reply) {
        try {
            const { id } = request.params;
            // Vérifier l'accès
            if (request.user.roles.includes('PAROISSIAL') &&
                request.user.paroisseId !== id) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const paroisse = await request.server.prisma.paroisse.findUnique({
                where: { id }
            });
            if (!paroisse) {
                return reply.code(404).send({
                    success: false,
                    error: 'Paroisse non trouvée'
                });
            }
            // Vérifier l'accès pour les VICARIAL
            if (request.user.roles.includes('VICARIAL') &&
                paroisse.vicariatId !== request.user.vicariatId) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const [totalLecteurs, lecteursParGrade, lecteursParSexe, participationsEnCours, coordinateur] = await Promise.all([
                // Total lecteurs
                request.server.prisma.lecteur.count({
                    where: { paroisseId: id }
                }),
                // Lecteurs par grade
                request.server.prisma.lecteur.groupBy({
                    by: ['gradeId'],
                    where: { paroisseId: id },
                    _count: true
                }),
                // Lecteurs par sexe
                request.server.prisma.lecteur.groupBy({
                    by: ['sexe'],
                    where: { paroisseId: id },
                    _count: true
                }),
                // Participations en cours
                request.server.prisma.participation.count({
                    where: {
                        lecteur: { paroisseId: id },
                        activite: { statut: 'EN_COURS' }
                    }
                }),
                // Coordinateur paroissial
                request.server.prisma.user.findFirst({
                    where: {
                        paroisseId: id,
                        userRoles: {
                            some: { role: 'PAROISSIAL' }
                        }
                    }
                })
            ]);
            // Récupérer les grades pour les noms
            const grades = await request.server.prisma.grade.findMany();
            const gradeMap = new Map(grades.map((g) => [g.id, g.nom]));
            const statistics = {
                totalLecteurs,
                participationsEnCours,
                coordinateur: coordinateur ? {
                    nom: coordinateur.nom,
                    prenom: coordinateur.prenom,
                    email: coordinateur.email,
                    telephone: coordinateur.telephone
                } : null,
                lecteursParGrade: lecteursParGrade.map((item) => ({
                    grade: gradeMap.get(item.gradeId) || 'Inconnu',
                    count: item._count
                })),
                lecteursParSexe: lecteursParSexe.map((item) => ({
                    sexe: item.sexe,
                    count: item._count
                }))
            };
            return reply.send({
                success: true,
                data: statistics
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des statistiques'
            });
        }
    }
}
exports.ParoisseController = ParoisseController;
