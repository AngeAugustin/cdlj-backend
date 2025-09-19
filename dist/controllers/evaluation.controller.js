"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EvaluationController = void 0;
class EvaluationController {
    static async create(request, reply) {
        try {
            const { nom, gradeId, activiteId } = request.body;
            // Vérifier que le grade existe
            const grade = await request.server.prisma.grade.findUnique({
                where: { id: gradeId }
            });
            if (!grade) {
                return reply.code(400).send({
                    success: false,
                    error: 'Grade non trouvé'
                });
            }
            // Vérifier que l'activité existe et est en cours
            const activite = await request.server.prisma.activite.findUnique({
                where: { id: activiteId }
            });
            if (!activite) {
                return reply.code(400).send({
                    success: false,
                    error: 'Activité non trouvée'
                });
            }
            if (activite.statut !== 'EN_COURS') {
                return reply.code(400).send({
                    success: false,
                    error: 'L\'activité doit être en cours pour créer une évaluation'
                });
            }
            // Vérifier qu'une évaluation n'existe pas déjà pour ce grade et cette activité
            const existingEvaluation = await request.server.prisma.evaluation.findFirst({
                where: {
                    gradeId,
                    activiteId
                }
            });
            if (existingEvaluation) {
                return reply.code(400).send({
                    success: false,
                    error: 'Une évaluation existe déjà pour ce grade et cette activité'
                });
            }
            // Créer l'évaluation
            const evaluation = await request.server.prisma.evaluation.create({
                data: {
                    nom,
                    gradeId,
                    activiteId
                },
                include: {
                    grade: true,
                    activite: true
                }
            });
            // Récupérer tous les lecteurs de ce grade qui participent à l'activité
            const participants = await request.server.prisma.participation.findMany({
                where: {
                    activiteId,
                    statutPaiement: 'PAYE',
                    lecteur: {
                        gradeId
                    }
                },
                select: {
                    lecteurId: true
                }
            });
            // Créer les résultats d'évaluation pour chaque participant
            if (participants.length > 0) {
                await request.server.prisma.evaluationResult.createMany({
                    data: participants.map((p) => ({
                        evaluationId: evaluation.id,
                        lecteurId: p.lecteurId
                    }))
                });
            }
            // Créer une notification
            await request.server.prisma.notification.create({
                data: {
                    userId: request.user.id,
                    titre: 'Nouvelle évaluation créée',
                    message: `L'évaluation "${evaluation.nom}" a été créée pour le grade ${grade.nom}`,
                    type: 'EVALUATION'
                }
            });
            return reply.code(201).send({
                success: true,
                data: {
                    ...evaluation,
                    _count: {
                        results: participants.length
                    }
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la création de l\'évaluation'
            });
        }
    }
    static async findAll(request, reply) {
        try {
            const { page = 1, limit = 10, search, sortBy = 'createdAt', sortOrder = 'desc', gradeId, activiteId } = request.Querystring;
            const skip = (page - 1) * limit;
            // Construire les conditions de recherche
            const where = {};
            if (search) {
                where.nom = { contains: search };
            }
            if (gradeId) {
                where.gradeId = gradeId;
            }
            if (activiteId) {
                where.activiteId = activiteId;
            }
            // Récupérer les évaluations
            const [evaluations, total] = await Promise.all([
                request.server.prisma.evaluation.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        grade: true,
                        activite: true,
                        _count: {
                            select: {
                                results: true
                            }
                        },
                        results: {
                            where: { isValidated: true },
                            select: { id: true }
                        }
                    }
                }),
                request.server.prisma.evaluation.count({ where })
            ]);
            const evaluationsWithStats = evaluations.map((e) => ({
                ...e,
                resultsValidated: e.results.length,
                results: undefined // Supprimer le tableau de résultats
            }));
            return reply.send({
                success: true,
                data: {
                    data: evaluationsWithStats,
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
                error: 'Erreur lors de la récupération des évaluations'
            });
        }
    }
    static async findOne(request, reply) {
        try {
            const { id } = request.Params;
            const evaluation = await request.server.prisma.evaluation.findUnique({
                where: { id },
                include: {
                    grade: true,
                    activite: true,
                    results: {
                        include: {
                            lecteur: {
                                include: {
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
                    }
                }
            });
            if (!evaluation) {
                return reply.code(404).send({
                    success: false,
                    error: 'Évaluation non trouvée'
                });
            }
            // Calculer les statistiques
            const totalResults = evaluation.results.length;
            const validatedResults = evaluation.results.filter((r) => r.isValidated).length;
            const averageNote = evaluation.results
                .filter((r) => r.isValidated && r.note !== null)
                .reduce((sum, r) => sum + r.note, 0) / (validatedResults || 1);
            return reply.send({
                success: true,
                data: {
                    ...evaluation,
                    statistiques: {
                        totalResults,
                        validatedResults,
                        averageNote: validatedResults > 0 ? averageNote : null
                    }
                }
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération de l\'évaluation'
            });
        }
    }
    static async update(request, reply) {
        try {
            const { id } = request.Params;
            const updateData = request.body;
            // Vérifier que l'évaluation existe
            const existingEvaluation = await request.server.prisma.evaluation.findUnique({
                where: { id }
            });
            if (!existingEvaluation) {
                return reply.code(404).send({
                    success: false,
                    error: 'Évaluation non trouvée'
                });
            }
            // Si modification du grade ou de l'activité, vérifier l'unicité
            if (updateData.gradeId || updateData.activiteId) {
                const gradeId = updateData.gradeId || existingEvaluation.gradeId;
                const activiteId = updateData.activiteId || existingEvaluation.activiteId;
                const duplicate = await request.server.prisma.evaluation.findFirst({
                    where: {
                        AND: [
                            { id: { not: id } },
                            { gradeId },
                            { activiteId }
                        ]
                    }
                });
                if (duplicate) {
                    return reply.code(400).send({
                        success: false,
                        error: 'Une évaluation existe déjà pour ce grade et cette activité'
                    });
                }
            }
            // Mettre à jour l'évaluation
            const updatedEvaluation = await request.server.prisma.evaluation.update({
                where: { id },
                data: updateData,
                include: {
                    grade: true,
                    activite: true
                }
            });
            return reply.send({
                success: true,
                data: updatedEvaluation
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la mise à jour de l\'évaluation'
            });
        }
    }
    static async delete(request, reply) {
        try {
            const { id } = request.Params;
            const evaluation = await request.server.prisma.evaluation.findUnique({
                where: { id }
            });
            if (!evaluation) {
                return reply.code(404).send({
                    success: false,
                    error: 'Évaluation non trouvée'
                });
            }
            // Supprimer l'évaluation (les résultats seront supprimés en cascade)
            await request.server.prisma.evaluation.delete({
                where: { id }
            });
            return reply.send({
                success: true,
                message: 'Évaluation supprimée avec succès'
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la suppression de l\'évaluation'
            });
        }
    }
    static async validateResult(request, reply) {
        try {
            const { evaluationResultId, note } = request.body;
            // Vérifier que le résultat existe
            const result = await request.server.prisma.evaluationResult.findUnique({
                where: { id: evaluationResultId },
                include: {
                    evaluation: true,
                    lecteur: true
                }
            });
            if (!result) {
                return reply.code(404).send({
                    success: false,
                    error: 'Résultat d\'évaluation non trouvé'
                });
            }
            // Mettre à jour le résultat
            const updatedResult = await request.server.prisma.evaluationResult.update({
                where: { id: evaluationResultId },
                data: {
                    note,
                    isValidated: true
                }
            });
            return reply.send({
                success: true,
                data: updatedResult,
                message: `Note de ${note} validée pour ${result.lecteur.nom} ${result.lecteur.prenom}`
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la validation du résultat'
            });
        }
    }
    static async getResults(request, reply) {
        try {
            const { id } = request.Params;
            const { vicariatId, paroisseId, validated } = request.Querystring;
            const evaluation = await request.server.prisma.evaluation.findUnique({
                where: { id }
            });
            if (!evaluation) {
                return reply.code(404).send({
                    success: false,
                    error: 'Évaluation non trouvée'
                });
            }
            // Construire les conditions
            const where = { evaluationId: id };
            if (validated !== undefined) {
                where.isValidated = validated;
            }
            if (vicariatId || paroisseId) {
                where.lecteur = {};
                if (vicariatId)
                    where.lecteur.vicariatId = vicariatId;
                if (paroisseId)
                    where.lecteur.paroisseId = paroisseId;
            }
            const results = await request.server.prisma.evaluationResult.findMany({
                where,
                include: {
                    lecteur: {
                        include: {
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
                data: results
            });
        }
        catch (error) {
            request.log.error(error);
            return reply.code(500).send({
                success: false,
                error: 'Erreur lors de la récupération des résultats'
            });
        }
    }
}
exports.EvaluationController = EvaluationController;
