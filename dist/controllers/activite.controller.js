"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActiviteController = void 0;
const constants_1 = require("../config/constants");
const helpers_1 = require("../utils/helpers");
const path_1 = __importDefault(require("path"));
class ActiviteController {
    static async create(request, reply) {
        try {
            const data = request.Body;
            // Vérifier les dates
            if (new Date(data.dateDebut) >= new Date(data.dateFin)) {
                return reply.code(400).send({
                    success: false,
                    error: 'La date de début doit être antérieure à la date de fin'
                });
            }
            if (new Date(data.delaiPaiement) > new Date(data.dateDebut)) {
                return reply.code(400).send({
                    success: false,
                    error: 'Le délai de paiement doit être avant la date de début'
                });
            }
            // Créer l'activité
            const activite = await request.server.prisma.activite.create({
                data: {
                    ...data,
                    createdById: request.user.id
                },
                include: {
                    createdBy: true
                }
            });
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: request.user.id,
                    titre: 'Nouvelle activité créée',
                    message: `L'activité "${activite.nom}" a été créée avec succès`,
                    type: 'ACTIVITE'
                }
            });
            return reply.code(201).send({
                success: true,
                data: activite
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création de l\'activité'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const { page = 1, limit = 10, search, sortBy = 'dateDebut', sortOrder = 'desc', statut } = request.Querystring;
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
            // Récupérer les activités
            const [activites, total] = await Promise.all([
                request.server.prisma.activite.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        createdBy: {
                            select: {
                                id: true,
                                nom: true,
                                prenom: true
                            }
                        },
                        _count: {
                            select: {
                                participations: true,
                                evaluations: true
                            }
                        }
                    }
                }),
                request.server.prisma.activite.count({ where })
            ]);
            return reply.send({
                success: true,
                data: {
                    data: activites,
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
                error: 'Erreur lors de la récupération des activités'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.Params;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id },
                include: {
                    createdBy: true,
                    participations: {
                        include: {
                            lecteur: {
                                include: {
                                    grade: true,
                                    paroisse: true,
                                    vicariat: true
                                }
                            }
                        }
                    },
                    evaluations: {
                        include: {
                            grade: true,
                            _count: {
                                select: {
                                    results: true
                                }
                            }
                        }
                    },
                    _count: {
                        select: {
                            participations: {
                                where: { statutPaiement: 'PAYE' }
                            }
                        }
                    }
                }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            return reply.send({
                success: true,
                data: activite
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
            const { id } = request.Params;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: {
                            participations: true,
                            evaluations: true
                        }
                    }
                }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            // Vérifier qu'il n'y a pas de données liées
            if (activite._count.participations > 0 || activite._count.evaluations > 0) {
                return reply.code(400).send({
                    success: false,
                    error: 'Impossible de supprimer cette activité car elle contient des données liées'
                });
            }
            // Supprimer l'image si elle existe
            if (activite.image) {
                const imagePath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.ACTIVITIES, activite.image);
                await (0, helpers_1.deleteFile)(imagePath);
            }
            // Supprimer l'activité
            await request.server.prisma.activite.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Activité supprimée avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression de l\'activité'
            });
        }
    }
    static async addParticipants(request, reply) {
        try {
            const { activiteId, lecteurIds } = request.Body;
            // Vérifier que l'activité existe et est en cours
            const activite = await request.server.prisma.activite.findUnique({
                where: { id: activiteId }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            if (activite.statut !== 'EN_COURS') {
                return reply.code(400).send({
                    success: false,
                    error: 'Cette activité n\'est plus en cours'
                });
            }
            // Vérifier que le délai de paiement n'est pas dépassé
            if (new Date() > new Date(activite.delaiPaiement)) {
                return reply.code(400).send({
                    success: false,
                    error: 'Le délai de paiement pour cette activité est dépassé'
                });
            }
            // Vérifier l'accès aux lecteurs
            let lecteurFilter = { id: { in: lecteurIds } };
            if (request.user.roles.includes('PAROISSIAL')) {
                lecteurFilter.paroisseId = request.user.paroisseId;
            }
            else if (request.user.roles.includes('VICARIAL')) {
                lecteurFilter.vicariatId = request.user.vicariatId;
            }
            const lecteurs = await request.server.prisma.lecteur.findMany({
                where: lecteurFilter
            });
            if (lecteurs.length !== lecteurIds.length) {
                return reply.code(400).send({
                    success: false,
                    error: 'Certains lecteurs sont invalides ou vous n\'avez pas accès à eux'
                });
            }
            // Récupérer les participations existantes
            const existingParticipations = await request.server.prisma.participation.findMany({
                where: {
                    activiteId,
                    lecteurId: { in: lecteurIds }
                }
            });
            const existingLecteurIds = existingParticipations.map((p) => p.lecteurId);
            const newLecteurIds = lecteurIds.filter((id) => !existingLecteurIds.includes(id));
            // Créer les nouvelles participations
            if (newLecteurIds.length > 0) {
                await request.server.prisma.participation.createMany({
                    data: newLecteurIds.map((lecteurId) => ({
                        lecteurId,
                        activiteId,
                        statutPaiement: 'PAYE',
                        datePaiement: new Date(),
                        montantPaye: activite.montant
                    }))
                });
            }
            // Mettre à jour les participations existantes
            if (existingLecteurIds.length > 0) {
                await request.server.prisma.participation.updateMany({
                    where: {
                        activiteId,
                        lecteurId: { in: existingLecteurIds }
                    },
                    data: {
                        statutPaiement: 'PAYE',
                        datePaiement: new Date(),
                        montantPaye: activite.montant
                    }
                });
            }
            return reply.send({
                success: true,
                message: `${lecteurIds.length} lecteur(s) ajouté(s) à l'activité`,
                data: {
                    nouveaux: newLecteurIds.length,
                    miseAJour: existingLecteurIds.length
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de l\'ajout des participants'
            });
        }
    }
    static async getParticipants(request, reply) {
        try {
            const { id } = request.Params;
            const { statut } = request.Querystring;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            // Construire les conditions
            const where = { activiteId: id };
            if (statut) {
                where.statutPaiement = statut;
            }
            // Filtrer selon le rôle
            if (request.user.roles.includes('PAROISSIAL')) {
                where.lecteur = { paroisseId: request.user.paroisseId };
            }
            else if (request.user.roles.includes('VICARIAL')) {
                where.lecteur = { vicariatId: request.user.vicariatId };
            }
            const participations = await request.server.prisma.participation.findMany({
                where,
                include: {
                    lecteur: {
                        include: {
                            grade: true,
                            paroisse: true,
                            vicariat: true
                        }
                    }
                },
                orderBy: [
                    { lecteur: { vicariat: { nom: 'asc' } } },
                    { lecteur: { paroisse: { nom: 'asc' } } },
                    { lecteur: { nom: 'asc' } }
                ]
            });
            return reply.send({
                success: true,
                data: participations
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des participants'
            });
        }
    }
    static async getNonParticipants(request, reply) {
        try {
            const { id } = request.Params;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            // Récupérer les IDs des lecteurs déjà participants
            const participations = await request.server.prisma.participation.findMany({
                where: { activiteId: id },
                select: { lecteurId: true }
            });
            const participantIds = participations.map((p) => p.lecteurId);
            // Construire les conditions pour les non-participants
            const where = {
                id: { notIn: participantIds }
            };
            // Filtrer selon le rôle
            if (request.user.roles.includes('PAROISSIAL')) {
                where.paroisseId = request.user.paroisseId;
            }
            else if (request.user.roles.includes('VICARIAL')) {
                where.vicariatId = request.user.vicariatId;
            }
            const nonParticipants = await request.server.prisma.lecteur.findMany({
                where,
                include: {
                    grade: true,
                    paroisse: true,
                    vicariat: true
                },
                orderBy: [
                    { vicariat: { nom: 'asc' } },
                    { paroisse: { nom: 'asc' } },
                    { nom: 'asc' }
                ]
            });
            return reply.send({
                success: true,
                data: nonParticipants
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des non-participants'
            });
        }
    }
    static async getStatistics(request, reply) {
        try {
            const { id } = request.Params;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id },
                include: {
                    participations: {
                        include: {
                            lecteur: {
                                include: {
                                    vicariat: true,
                                    paroisse: true
                                }
                            }
                        }
                    },
                    _count: {
                        select: {
                            participations: {
                                where: { statutPaiement: 'PAYE' }
                            }
                        }
                    }
                }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            } // Calculer les statistiques
            const totalParticipants = activite.participations.length;
            const participantsPaye = activite._count.participations;
            const montantTotal = participantsPaye * activite.montant;
            // Grouper les participants par vicariat et paroisse si l'utilisateur a les droits
            let statistiquesParVicariat = [];
            let statistiquesParParoisse = [];
            if (request.user.roles.includes('DIOCESAIN') || request.user.roles.includes('SUPERADMIN')) {
                const groupByVicariat = activite.participations.reduce((acc, p) => {
                    const key = p.lecteur.vicariatId;
                    if (!acc[key]) {
                        acc[key] = {
                            vicariat: p.lecteur.vicariat,
                            count: 0,
                            paye: 0
                        };
                    }
                    acc[key].count++;
                    if (p.statutPaiement === 'PAYE')
                        acc[key].paye++;
                    return acc;
                }, {});
                statistiquesParVicariat = Object.values(groupByVicariat);
            }
            if (request.user.roles.includes('VICARIAL') ||
                request.user.roles.includes('DIOCESAIN') ||
                request.user.roles.includes('SUPERADMIN')) {
                const vicariatFilter = request.user.roles.includes('VICARIAL')
                    ? request.user.vicariatId
                    : null;
                const filteredParticipations = vicariatFilter
                    ? activite.participations.filter((p) => p.lecteur.vicariatId === vicariatFilter)
                    : activite.participations;
                const groupByParoisse = filteredParticipations.reduce((acc, p) => {
                    const key = p.lecteur.paroisseId;
                    if (!acc[key]) {
                        acc[key] = {
                            paroisse: p.lecteur.paroisse,
                            count: 0,
                            paye: 0
                        };
                    }
                    acc[key].count++;
                    if (p.statutPaiement === 'PAYE')
                        acc[key].paye++;
                    return acc;
                }, {});
                statistiquesParParoisse = Object.values(groupByParoisse);
            }
            return reply.send({
                success: true,
                data: {
                    ...activite,
                    statistiques: {
                        totalParticipants,
                        participantsPaye,
                        montantTotal,
                        statistiquesParVicariat,
                        statistiquesParParoisse
                    }
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération de l\'activité'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.Params;
            const updateData = request.Body;
            // Vérifier que l'activité existe
            const existingActivite = await request.server.prisma.activite.findUnique({
                where: { id }
            });
            if (!existingActivite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            // Vérifier les dates si elles sont modifiées
            if (updateData.dateDebut || updateData.dateFin) {
                const dateDebut = updateData.dateDebut || existingActivite.dateDebut;
                const dateFin = updateData.dateFin || existingActivite.dateFin;
                if (new Date(dateDebut) >= new Date(dateFin)) {
                    return reply.code(400).send({
                        success: false,
                        error: 'La date de début doit être antérieure à la date de fin'
                    });
                }
            }
            // Si une nouvelle image est uploadée, supprimer l'ancienne
            if (updateData.image && existingActivite.image) {
                const oldImagePath = path_1.default.join(process.cwd(), constants_1.UPLOAD_PATHS.ACTIVITIES, existingActivite.image);
                await (0, helpers_1.deleteFile)(oldImagePath);
            }
            // Mettre à jour l'activité
            const updatedActivite = await request.server.prisma.activite.update({
                where: { id },
                data: updateData,
                include: {
                    createdBy: true
                }
            });
            return reply.send({
                success: true,
                data: updatedActivite
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour de l\'activité'
            });
        }
    }
    static async updateStatus(request, reply) {
        try {
            const { id } = request.Params;
            const { statut } = request.Body;
            const activite = await request.server.prisma.activite.findUnique({
                where: { id }
            });
            if (!activite) {
                return reply.code(404).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            // Vérifier que le statut est valide
            if (!['EN_COURS', 'TERMINE'].includes(statut)) {
                return reply.code(400).send({
                    success: false,
                    error: 'Statut invalide'
                });
            }
            // Mettre à jour le statut de l'activité
            const updatedActivite = await request.server.prisma.activite.update({
                where: { id },
                data: { statut }
            });
            return reply.send({
                success: true,
                data: updatedActivite
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour du statut de l\'activité'
            });
        }
    }
}
exports.ActiviteController = ActiviteController;
