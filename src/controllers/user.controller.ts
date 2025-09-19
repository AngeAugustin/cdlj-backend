// src/controllers/user.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { CreateUserInput, UpdateUserInput } from '../types/user.types';
import { PaginationQuery } from '../types/global.types';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { validateParoisseInVicariat } from '../utils/validators';
import { Role } from '@prisma/client';

export class UserController {
  static async create(
    request: FastifyRequest<{ Body: CreateUserInput }>,
    reply: FastifyReply
  ) {
    try {
      const { email, password, roles, vicariatId, paroisseId, ...userData } = request.body;

      // Validations des champs obligatoires selon les rôles
      if (!vicariatId || !paroisseId) {
        return reply.code(400).send({
          success: false,
          error: 'Le vicariat et la paroisse sont obligatoires lors de la création d\'un utilisateur',
        });
      }

      // Vérifier que le vicariat existe
      const vicariat = await request.server.prisma.vicariat.findUnique({
        where: { id: vicariatId },
      });

      if (!vicariat) {
        return reply.code(400).send({
          success: false,
          error: 'Le vicariat spécifié n\'existe pas',
        });
      }

      // Vérifier que la paroisse existe et appartient au vicariat
      const isValidParoisse = await validateParoisseInVicariat(
        vicariatId, 
        paroisseId, 
        request.server.prisma
      );

      if (!isValidParoisse) {
        return reply.code(400).send({
          success: false,
          error: 'La paroisse spécifiée n\'existe pas ou n\'appartient pas au vicariat sélectionné',
        });
      }

      // Vérifier si l'email existe déjà
      const existingUser = await request.server.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return reply.code(400).send({
          success: false,
          error: 'Cet email est déjà utilisé',
        });
      }

      // Hasher le mot de passe
      const hashedPassword = await bcrypt.hash(password, 10);

      // Créer l'utilisateur avec ses rôles
      const user = await request.server.prisma.user.create({
        data: {
          nom: userData.nom,
          prenom: userData.prenom,
          telephone: userData.telephone,
          email,
          password: hashedPassword,
          vicariatId,
          paroisseId,
          userRoles: {
            create: roles.map((role: any) => ({ role })),
          },
        } as any,
        include: {
          userRoles: true,
          vicariat: true,
          paroisse: true,
        },
      });

      // Formater la réponse
      interface UserRole {
        id: string;
        userId: string;
        role: Role;
      }

      interface UserWithRoles {
        id: string;
        email: string;
        nom: string;
        prenom: string;
        telephone: string;
        vicariat?: any;
        paroisse?: any;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userRoles: UserRole[];
        password: string;
      }

      const userWithRoles: any = user;
      const userRoles: Role[] = userWithRoles.userRoles.map((ur: any) => ur.role);
      const { password: _, ...userWithoutPassword } = user;

      return reply.code(201).send({
        success: true,
        data: {
          ...userWithoutPassword,
          roles: userRoles,
        },
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la création de l\'utilisateur',
      });
    }
  }

  static async findAll(
    request: FastifyRequest<{ Querystring: PaginationQuery & { role?: Role } }>,
    reply: FastifyReply
  ) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        sortBy = 'createdAt', 
        sortOrder = 'desc',
        role 
      } = request.query;

      const skip = (page - 1) * limit;

      // Construire les conditions de recherche
      const where: any = {};
      
      if (search) {
        where.OR = [
          { nom: { contains: search } },
          { prenom: { contains: search } },
          { email: { contains: search } },
          { telephone: { contains: search } },
        ];
      }

      if (role) {
        where.userRoles = {
          some: { role },
        };
      }

      // Récupérer les utilisateurs
      const [users, total] = await Promise.all([
        request.server.prisma.user.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            userRoles: true,
            vicariat: true,
            paroisse: true,
          },
        }),
        request.server.prisma.user.count({ where }),
      ]);

      // Formater les utilisateurs
      interface UserRole {
        id: string;
        userId: string;
        role: Role;
      }

      interface UserWithRelations {
        id: string;
        email: string;
        nom: string;
        prenom: string;
        telephone: string;
        vicariat?: any;
        paroisse?: any;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userRoles: UserRole[];
        password: string;
      }

      interface FormattedUser {
        id: string;
        email: string;
        nom: string;
        prenom: string;
        telephone: string;
        vicariat?: any;
        paroisse?: any;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        roles: Role[];
      }

      const formattedUsers: FormattedUser[] = (users as UserWithRelations[]).map((user: UserWithRelations): FormattedUser => {
        const roles: Role[] = user.userRoles.map((ur: UserRole) => ur.role);
        const { password, userRoles, ...userData } = user;
        return { ...userData, roles };
      });

      return reply.send({
        success: true,
        data: {
          data: formattedUsers,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des utilisateurs',
      });
    }
  }

  static async findOne(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params;

      const user = await request.server.prisma.user.findUnique({
        where: { id },
        include: {
          userRoles: true,
          vicariat: true,
          paroisse: true,
        },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé',
        });
      }

      // Formater la réponse
      interface UserRole {
        id: string;
        userId: string;
        role: Role;
      }

      const roles: Role[] = (user.userRoles as UserRole[]).map((ur: UserRole) => ur.role);
      const { password, userRoles, ...userData } = user;

      return reply.send({
        success: true,
        data: { ...userData, roles },
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération de l\'utilisateur',
      });
    }
  }

  static async update(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateUserInput }>,
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params;
      const { roles, ...updateData } = request.body;

      // Vérifier si l'utilisateur existe
      const existingUser = await request.server.prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé',
        });
      }

      // Préparer les données de mise à jour
      const data: any = { ...updateData };

      // Mettre à jour les rôles si fournis
      if (roles && roles.length > 0) {
        // Supprimer les anciens rôles et créer les nouveaux
        await request.server.prisma.userRole.deleteMany({
          where: { userId: id },
        });

        data.userRoles = {
          create: roles.map(role => ({ role })),
        };
      }

      // Mettre à jour l'utilisateur
      const updatedUser = await request.server.prisma.user.update({
        where: { id },
        data,
        include: {
          userRoles: true,
          vicariat: true,
          paroisse: true,
        },
      });

      // Formater la réponse
      interface UserRole {
        id: string;
        userId: string;
        role: Role;
      }

      const userRoles: Role[] = (updatedUser.userRoles as UserRole[]).map((ur: UserRole) => ur.role);
      const { password, userRoles: _, ...userData } = updatedUser;

      return reply.send({
        success: true,
        data: { ...userData, roles: userRoles },
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la mise à jour de l\'utilisateur',
      });
    }
  }

  static async delete(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params;

      // Vérifier si l'utilisateur existe
      const user = await request.server.prisma.user.findUnique({
        where: { id },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé',
        });
      }

      // Supprimer l'utilisateur (les rôles seront supprimés automatiquement grâce à onDelete: Cascade)
      await request.server.prisma.user.delete({
        where: { id },
      });

      return reply.send({
        success: true,
        message: 'Utilisateur supprimé avec succès',
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la suppression de l\'utilisateur',
      });
    }
  }

  static async toggleStatus(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    try {
      const { id } = request.params;

      const user = await request.server.prisma.user.findUnique({
        where: { id },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé',
        });
      }

      const updatedUser = await request.server.prisma.user.update({
        where: { id },
        data: { isActive: !user.isActive },
      });

      return reply.send({
        success: true,
        data: { 
          id: updatedUser.id,
          isActive: updatedUser.isActive,
        },
        message: `Utilisateur ${updatedUser.isActive ? 'activé' : 'désactivé'} avec succès`,
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors du changement de statut',
      });
    }
  }

  // Méthode pour récupérer les options de vicariats et paroisses
  static async getCreationOptions(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      // Récupérer tous les vicariats avec leurs paroisses
      const vicariats = await request.server.prisma.vicariat.findMany({
        include: {
          paroisses: {
            select: {
              id: true,
              nom: true,
              cure: true
            }
          }
        },
        orderBy: { nom: 'asc' }
      });

      return reply.send({
        success: true,
        data: {
          vicariats: vicariats.map(v => ({
            id: v.id,
            nom: v.nom,
            abreviation: v.abreviation,
            paroisses: v.paroisses
          }))
        },
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération des options',
      });
    }
  }
}