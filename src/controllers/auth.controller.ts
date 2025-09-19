// src/controllers/auth.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { LoginRequest, LoginResponse } from '../types/auth.types';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

export class AuthController {
  static async login(
    request: FastifyRequest<{ Body: LoginRequest }>, 
    reply: FastifyReply
  ) {
    try {
      const { email, password } = request.body;

      // Vérifier l'utilisateur
      const user = await request.server.prisma.user.findUnique({
        where: { email },
        include: { 
          userRoles: true,
          vicariat: true,
          paroisse: true,
        },
      });

      if (!user) {
        return reply.code(401).send({
          success: false,
          error: 'Identifiants invalides',
        });
      }

      if (!user.isActive) {
        return reply.code(401).send({
          success: false,
          error: 'Compte désactivé',
        });
      }

      // Vérifier le mot de passe
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return reply.code(401).send({
          success: false,
          error: 'Identifiants invalides',
        });
      }

      // Formater les rôles
      interface UserRole {
        id: number;
        userId: number;
        role: string;
      }

      const roles = (user.userRoles as any[]).map((ur: any) => ur.role);

      // Créer le token JWT
      const token = request.server.jwt.sign({
        id: user.id,
        email: user.email,
        roles,
      });

      // Préparer la réponse
      const response: LoginResponse = {
        user: {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          email: user.email,
          roles,
          vicariatId: user.vicariatId || undefined,
          paroisseId: user.paroisseId || undefined,
        },
        token,
      };

      // Créer une notification de connexion
      await request.server.prisma.notification.create({
        data: {
          userId: user.id,
          titre: 'Connexion réussie',
          message: `Connexion depuis ${request.ip}`,
          type: 'AUTH',
        },
      });

      return reply.send({
        success: true,
        data: response,
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la connexion',
      });
    }
  }

  static async logout(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      // Ici on pourrait implémenter une blacklist de tokens si nécessaire
      
      return reply.send({
        success: true,
        message: 'Déconnexion réussie',
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la déconnexion',
      });
    }
  }

  static async me(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      const user = await request.server.prisma.user.findUnique({
        where: { id: request.user.id },
        include: {
          userRoles: true,
          vicariat: true,
          paroisse: true,
          notifications: {
            where: { isRead: false },
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé',
        });
      }

      // Formater les rôles
      interface UserRole {
        id: number;
        userId: number;
        role: string;
      }
      const roles = (user.userRoles as any[]).map((ur: any) => ur.role);

      const userData = {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone,
        adresse: user.adresse,
        roles,
        vicariat: user.vicariat,
        paroisse: user.paroisse,
        unreadNotifications: user.notifications.length,
        notifications: user.notifications,
      };

      return reply.send({
        success: true,
        data: userData,
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors de la récupération du profil',
      });
    }
  }

  static async changePassword(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    try {
      const { oldPassword, newPassword } = request.body as { oldPassword: string; newPassword: string };

      // Récupérer l'utilisateur avec le mot de passe
      const user = await request.server.prisma.user.findUnique({
        where: { id: request.user.id },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'Utilisateur non trouvé', 
        });
      }

      // Vérifier l'ancien mot de passe
      const isOldPasswordValid = await bcrypt.compare(oldPassword, user.password);
      if (!isOldPasswordValid) {
        return reply.code(400).send({
          success: false,
          error: 'Ancien mot de passe incorrect',
        });
      }

      // Hasher le nouveau mot de passe
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Mettre à jour le mot de passe
      await request.server.prisma.user.update({
        where: { id: request.user.id },
        data: { password: hashedPassword },
      });

      // Créer une notification
      await request.server.prisma.notification.create({
        data: {
          userId: user.id,
          titre: 'Mot de passe modifié',
          message: 'Votre mot de passe a été modifié avec succès',
          type: 'SECURITY',
        },
      });

      return reply.send({
        success: true,
        message: 'Mot de passe modifié avec succès',
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        success: false,
        error: 'Erreur lors du changement de mot de passe',
      });
    }
  }
}