"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssembleeController = void 0;
const constants_1 = require("../config/constants");
const helpers_1 = require("../utils/helpers");
const path_1 = __importDefault(require("path"));
class AssembleeController {
    static async create(request, reply) {
        try {
            const { nom, date, lieu } = request.body;
            // Créer l'assemblée générale
            const assemblee = await request.server.prisma.assembleeGenerale.create({
                data: {
                    nom,
                    date: new Date(date),
                    lieu
                }
            });
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: request.user.id,
                    titre: 'Nouvelle assemblée générale créée',
                    message: `L'assemblée générale "${assemblee.nom}" a été créée pour le ${new Date(date).toLocaleDateString('fr-FR')}`,
                    type: 'ASSEMBLEE'
                }
            });
            return reply.code(201).send({
                success: true,
                data: assemblee
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création de l\'assemblée générale'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const { page = 1, limit = 10, search, sortBy = 'date', sortOrder = 'desc', statut } = request.query;
            const skip = (page - 1) * limit;
            // Construire les conditions de recherche
            const where = {};
            if (search) {
                where.OR = [
                    { nom: { contains: search } },
                    { lieu: { contains: search } }
                ];
            }
            if (statut) {
                where.statut = statut;
            }
            // Récupérer les assemblées
            const [assemblees, total] = await Promise.all([
                request.server.prisma.assembleeGenerale.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        _count: {
                            select: {
                                rapports: true
                            }
                        }
                    }
                }),
                request.server.prisma.assembleeGenerale.count({ where })
            ]);
            return reply.send({
                success: true,
                data: {
                    data: assemblees,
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
                error: 'Erreur lors de la récupération des assemblées générales'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.params;
            const assemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id },
                include: {
                    rapports: true
                }
            });
            if (!assemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            // Si l'utilisateur est VICARIAL, filtrer les rapports
            let rapportsFiltres = assemblee.rapports;
            if (request.user.roles.includes('VICARIAL')) {
                rapportsFiltres = assemblee.rapports.filter((r) => r.vicariatId === request.user.vicariatId);
            }
            // Récupérer les informations des vicariats pour les rapports
            const vicariatIds = [...new Set(rapportsFiltres.map((r) => r.vicariatId))];
            const vicariats = await request.server.prisma.vicariat.findMany({
                where: { id: { in: vicariatIds } }
            });
            const vicariatMap = new Map(vicariats.map((v) => [v.id, v]));
            const rapportsAvecVicariat = rapportsFiltres.map((r) => ({
                ...r,
                vicariat: vicariatMap.get(r.vicariatId)
            }));
            return reply.send({
                success: true,
                data: {
                    ...assemblee,
                    rapports: rapportsAvecVicariat
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération de l\'assemblée générale'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.params;
            const updateData = request.body;
            // Vérifier que l'assemblée existe
            const existingAssemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id }
            });
            if (!existingAssemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            // Mettre à jour l'assemblée
            const updatedAssemblee = await request.server.prisma.assembleeGenerale.update({
                where: { id },
                data: {
                    ...updateData,
                    date: updateData.date ? new Date(updateData.date) : undefined
                }
            });
            return reply.send({
                success: true,
                data: updatedAssemblee
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour de l\'assemblée générale'
            });
        }
    }
    static async updateStatus(request, reply) {
        try {
            const { id } = request.params;
            const { statut } = request.body;
            const assemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id }
            });
            if (!assemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            const updatedAssemblee = await request.server.prisma.assembleeGenerale.update({
                where: { id },
                data: { statut }
            });
            return reply.send({
                success: true,
                data: updatedAssemblee
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour du statut'
            });
        }
    }
    static async delete(request, reply) {
        try {
            const { id } = request.params;
            const assemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id },
                include: {
                    rapports: true
                }
            });
            if (!assemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            // Supprimer les fichiers de rapports
            for (const rapport of assemblee.rapports) {
                const filePath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.REPORTS, rapport.fichier);
                await (0, helpers_1.deleteFile)(filePath);
            }
            // Supprimer l'assemblée (les rapports seront supprimés en cascade)
            await request.server.prisma.assembleeGenerale.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Assemblée générale supprimée avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression de l\'assemblée générale'
            });
        }
    }
    static async uploadRapport(request, reply) {
        try {
            const { assembleegeneraleId, fichier } = request.body;
            // Vérifier que l'assemblée existe et est en cours
            const assemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id: assembleegeneraleId }
            });
            if (!assemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            if (assemblee.statut !== 'EN_COURS') {
                return reply.code(400).send({
                    success: false,
                    error: 'Cette assemblée générale est terminée'
                });
            }
            // Déterminer le vicariat de l'utilisateur
            if (!request.user.vicariatId) {
                return reply.code(400).send({
                    success: false,
                    error: 'Vous devez être associé à un vicariat pour soumettre un rapport'
                });
            }
            // Vérifier si un rapport existe déjà pour ce vicariat
            const existingRapport = await request.server.prisma.rapport.findFirst({
                where: {
                    assembleegeneraleId,
                    vicariatId: request.user.vicariatId
                }
            });
            if (existingRapport) {
                // Supprimer l'ancien fichier
                const oldFilePath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.REPORTS, existingRapport.fichier);
                await (0, helpers_1.deleteFile)(oldFilePath);
                // Mettre à jour avec le nouveau fichier
                const updatedRapport = await request.server.prisma.rapport.update({
                    where: { id: existingRapport.id },
                    data: { fichier }
                });
                return reply.send({
                    success: true,
                    message: 'Rapport mis à jour avec succès',
                    data: updatedRapport
                });
            }
            else {
                // Créer un nouveau rapport
                const rapport = await request.server.prisma.rapport.create({
                    data: {
                        assembleegeneraleId,
                        vicariatId: request.user.vicariatId,
                        fichier
                    }
                });
                return reply.code(201).send({
                    success: true,
                    message: 'Rapport soumis avec succès',
                    data: rapport
                });
            }
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de l\'upload du rapport'
            });
        }
    }
    static async downloadRapport(request, reply) {
        try {
            const { id, rapportId } = request.params;
            const rapport = await request.server.prisma.rapport.findFirst({
                where: {
                    id: rapportId,
                    assembleegeneraleId: id
                }
            });
            if (!rapport) {
                return reply.code(404).send({
                    success: false,
                    error: 'Rapport non trouvé'
                });
            }
            // Vérifier l'accès
            if (request.user.roles.includes('VICARIAL') &&
                rapport.vicariatId !== request.user.vicariatId) {
                return reply.code(403).send({
                    success: false,
                    error: 'Accès refusé'
                });
            }
            const filePath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.REPORTS, rapport.fichier);
            // Vérifier que le fichier existe
            try {
                await require('fs').promises.access(filePath);
            }
            catch {
                return reply.code(404).send({
                    success: false,
                    error: 'Fichier non trouvé'
                });
            }
            return reply.sendFile(rapport.fichier, constants_1.UPLOAD_PATHS.REPORTS);
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors du téléchargement du rapport'
            });
        }
    }
    static async getAllRapports(request, reply) {
        try {
            const { id } = request.params;
            const assemblee = await request.server.prisma.assembleeGenerale.findUnique({
                where: { id }
            });
            if (!assemblee) {
                return reply.code(404).send({
                    success: false,
                    error: 'Assemblée générale non trouvée'
                });
            }
            // Construire les conditions selon le rôle
            const where = { assembleegeneraleId: id };
            if (request.user.roles.includes('VICARIAL')) {
                where.vicariatId = request.user.vicariatId;
            }
            const rapports = await request.server.prisma.rapport.findMany({
                where,
                include: {
                    vicariat: true
                }
            });
            return reply.send({
                success: true,
                data: rapports
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des rapports'
            });
        }
    }
}
exports.AssembleeController = AssembleeController;
