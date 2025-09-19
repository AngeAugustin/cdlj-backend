import { FastifyInstance } from 'fastify';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import bcrypt from 'bcrypt';

export function configurePassport(app: FastifyInstance) {
  // Stratégie locale pour la connexion
  passport.use(
    new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password',
      },
      async (email, password, done) => {
        try {
          const user = await app.prisma.user.findUnique({
            where: { email },
            include: { userRoles: true },
          });

          if (!user) {
            return done(null, false, { message: 'Email incorrect' });
          }

          if (!user.isActive) {
            return done(null, false, { message: 'Compte désactivé' });
          }

          const isPasswordValid = await bcrypt.compare(password, user.password);
          if (!isPasswordValid) {
            return done(null, false, { message: 'Mot de passe incorrect' });
          }

          const roles = user.userRoles.map((ur: any) => ur.role);
          const { password: userPassword, userRoles, ...safeUser } = user;
          const userWithRoles = { ...safeUser, roles };

          return done(null, userWithRoles);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  // Stratégie JWT pour l'authentification
  passport.use(
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
      },
      async (jwtPayload, done) => {
        try {
          const user = await app.prisma.user.findUnique({
            where: { id: jwtPayload.id },
            include: { userRoles: true },
          });

          if (!user || !user.isActive) {
            return done(null, false);
          }

          const roles = user.userRoles.map((ur: any) => ur.role);
          const { password, userRoles, ...safeUser } = user;
          const userWithRoles = { ...safeUser, roles };

          return done(null, userWithRoles);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  // Sérialisation/Désérialisation
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await app.prisma.user.findUnique({
        where: { id },
        include: { userRoles: true },
      });

      if (user) {
        const roles = user.userRoles.map((ur: any) => ur.role);
        const { password, userRoles, ...safeUser } = user;
        const userWithRoles = { ...safeUser, roles };

        done(null, userWithRoles);
      } else {
        done(null, false);
      }
    } catch (error) {
      done(error, false);
    }
  });
}
