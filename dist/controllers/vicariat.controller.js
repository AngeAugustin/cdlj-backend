"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VicariatController = void 0;
const constants_1 = require("../config/constants");
const helpers_1 = require("../utils/helpers");
const path_1 = __importDefault(require("path"));
class VicariatController {
    static async create(request, reply) {
        try {
            // Logging pour déboguer
            request.log.info('Données reçues:', {
                body: request.body,
                logoType: typeof request.body?.logo,
                logoValue: request.body?.logo
            });
            const { nom, abreviation, aumonier, logo } = request.body;
            // Validation manuelle des champs requis
            if (!nom || !abreviation || !aumonier) {
                return reply.code(400).send({
                    success: false,
                    error: 'Les champs nom, abreviation et aumonier sont obligatoires',
                    details: {
                        nom: !nom ? 'Manquant' : 'OK',
                        abreviation: !abreviation ? 'Manquant' : 'OK',
                        aumonier: !aumonier ? 'Manquant' : 'OK'
                    }
                });
            }
            // Vérifier l'unicité du nom et de l'abréviation
            const existing = await request.server.prisma.vicariat.findFirst({
                where: {
                    OR: [
                        { nom },
                        { abreviation }
                    ]
                }
            });
            if (existing) {
                return reply.code(400).send({
                    success: false,
                    error: 'Un vicariat avec ce nom ou cette abréviation existe déjà'
                });
            }
            // Créer le vicariat
            const vicariat = await request.server.prisma.vicariat.create({
                data: {
                    nom,
                    abreviation: abreviation.toUpperCase(),
                    aumonier,
                    logo: typeof logo === 'string' && logo.trim() ? logo : null
                }
            });
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: request.user.id,
                    titre: 'Nouveau vicariat créé',
                    message: `Le vicariat ${vicariat.nom} a été créé avec succès`,
                    type: 'VICARIAT'
                }
            });
            return reply.code(201).send({
                success: true,
                data: vicariat
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création du vicariat'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const { page = 1, limit = 10, search, sortBy = 'nom', sortOrder = 'asc' } = request.query;
            const skip = (page - 1) * limit;
            // Construire les conditions de recherche
            const where = {};
            if (search) {
                where.OR = [
                    { nom: { contains: search } },
                    { abreviation: { contains: search } },
                    { aumonier: { contains: search } }
                ];
            }
            // Si l'utilisateur est VICARIAL, filtrer seulement son vicariat
            if (request.user.roles.includes('VICARIAL')) {
                where.id = request.user.vicariatId;
            }
            // Récupérer les vicariats
            const [vicariats, total] = await Promise.all([
                request.server.prisma.vicariat.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        _count: {
                            select: {
                                paroisses: true,
                                lecteurs: true,
                                users: true
                            }
                        }
                    }
                }),
                request.server.prisma.vicariat.count({ where })
            ]);
            return reply.send({
                success: true,
                data: {
                    data: vicariats,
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
                error: 'Erreur lors de la récupération des vicariats'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.params;
            // Vérifier l'accès pour les VICARIAL
            if (request.user.roles.includes('VICARIAL') &&
                request.user.vicariatId !== id) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const vicariat = await request.server.prisma.vicariat.findUnique({
                where: { id },
                include: {
                    paroisses: {
                        include: {
                            _count: {
                                select: {
                                    lecteurs: true,
                                    users: true
                                }
                            }
                        }
                    },
                    _count: {
                        select: {
                            lecteurs: true,
                            users: true,
                            cotisations: true
                        }
                    }
                }
            });
            if (!vicariat) {
                return reply.code(404).send({
                    success: false,
                    error: 'Vicariat non trouvé'
                });
            }
            return reply.send({
                success: true,
                data: vicariat
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération du vicariat'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.params;
            const updateData = request.body;
            // Vérifier que le vicariat existe
            const existingVicariat = await request.server.prisma.vicariat.findUnique({
                where: { id }
            });
            if (!existingVicariat) {
                return reply.code(404).send({
                    success: false,
                    error: 'Vicariat non trouvé'
                });
            }
            // Si modification du nom ou de l'abréviation, vérifier l'unicité
            if (updateData.nom || updateData.abreviation) {
                const duplicate = await request.server.prisma.vicariat.findFirst({
                    where: {
                        AND: [
                            { id: { not: id } },
                            {
                                OR: [
                                    updateData.nom ? { nom: updateData.nom } : {},
                                    updateData.abreviation ? { abreviation: updateData.abreviation } : {}
                                ]
                            }
                        ]
                    }
                });
                if (duplicate) {
                    return reply.code(400).send({
                        success: false,
                        error: 'Un vicariat avec ce nom ou cette abréviation existe déjà'
                    });
                }
            }
            // Si un nouveau logo est uploadé, supprimer l'ancien
            if (updateData.logo && existingVicariat.logo) {
                const oldLogoPath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.LOGOS, existingVicariat.logo);
                await (0, helpers_1.deleteFile)(oldLogoPath);
            }
            // Mettre à jour le vicariat
            const cleanUpdateData = { ...updateData };
            // Nettoyer le champ logo si il n'est pas valide
            if ('logo' in cleanUpdateData) {
                if (typeof cleanUpdateData.logo === 'string' && cleanUpdateData.logo.trim()) {
                    // Logo valide, garder tel quel
                }
                else {
                    // Logo invalide ou vide, le supprimer de l'update
                    delete cleanUpdateData.logo;
                }
            }
            const updatedVicariat = await request.server.prisma.vicariat.update({
                where: { id },
                data: {
                    ...cleanUpdateData,
                    abreviation: cleanUpdateData.abreviation?.toUpperCase()
                }
            });
            return reply.send({
                success: true,
                data: updatedVicariat
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour du vicariat'
            });
        }
    }
    static async delete(request, reply) {
        try {
            const { id } = request.params;
            const vicariat = await request.server.prisma.vicariat.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: {
                            paroisses: true,
                            lecteurs: true,
                            users: true
                        }
                    }
                }
            });
            if (!vicariat) {
                return reply.code(404).send({
                    success: false,
                    error: 'Vicariat non trouvé'
                });
            }
            // Vérifier qu'il n'y a pas de données liées
            if (vicariat._count.paroisses > 0 ||
                vicariat._count.lecteurs > 0 ||
                vicariat._count.users > 0) {
                return reply.code(400).send({
                    success: false,
                    error: 'Impossible de supprimer ce vicariat car il contient des données liées'
                });
            }
            // Supprimer le logo si il existe
            if (vicariat.logo) {
                const logoPath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.LOGOS, vicariat.logo);
                await (0, helpers_1.deleteFile)(logoPath);
            }
            // Supprimer le vicariat
            await request.server.prisma.vicariat.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Vicariat supprimé avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression du vicariat'
            });
        }
    }
    static async getStatistics(request, reply) {
        try {
            const { id } = request.params;
            // Vérifier l'accès pour les VICARIAL
            if (request.user.roles.includes('VICARIAL') &&
                request.user.vicariatId !== id) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const [totalParoisses, totalLecteurs, totalActivites, lecteursParGrade, lecteursParSexe, participationsEnCours] = await Promise.all([
                // Total paroisses
                request.server.prisma.paroisse.count({
                    where: { vicariatId: id }
                }),
                // Total lecteurs
                request.server.prisma.lecteur.count({
                    where: { vicariatId: id }
                }),
                // Total activités
                request.server.prisma.activite.count({
                    where: { statut: 'EN_COURS' }
                }),
                // Lecteurs par grade
                request.server.prisma.lecteur.groupBy({
                    by: ['gradeId'],
                    where: { vicariatId: id },
                    _count: true
                }),
                // Lecteurs par sexe
                request.server.prisma.lecteur.groupBy({
                    by: ['sexe'],
                    where: { vicariatId: id },
                    _count: true
                }),
                // Participations en cours
                request.server.prisma.participation.count({
                    where: {
                        lecteur: { vicariatId: id },
                        activite: { statut: 'EN_COURS' }
                    }
                })
            ]);
            // Récupérer les grades pour les noms
            const grades = await request.server.prisma.grade.findMany();
            const gradeMap = new Map(grades.map((g) => [g.id, g.nom]));
            const statistics = {
                totalParoisses,
                totalLecteurs,
                totalActivites,
                participationsEnCours,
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
exports.VicariatController = VicariatController;
