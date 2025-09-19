"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.configurePassport = configurePassport;
const passport_1 = __importDefault(require("passport"));
const passport_local_1 = require("passport-local");
const passport_jwt_1 = require("passport-jwt");
const bcrypt_1 = __importDefault(require("bcrypt"));
function configurePassport(app) {
    // Stratégie locale pour la connexion
    passport_1.default.use(new passport_local_1.Strategy({
        usernameField: 'email',
        passwordField: 'password',
    }, async (email, password, done) => {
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
            const isPasswordValid = await bcrypt_1.default.compare(password, user.password);
            if (!isPasswordValid) {
                return done(null, false, { message: 'Mot de passe incorrect' });
            }
            const roles = user.userRoles.map((ur) => ur.role);
            const { password: userPassword, userRoles, ...safeUser } = user;
            const userWithRoles = { ...safeUser, roles };
            return done(null, userWithRoles);
        }
        catch (error) {
            return done(error);
        }
    }));
    // Stratégie JWT pour l'authentification
    passport_1.default.use(new passport_jwt_1.Strategy({
        jwtFromRequest: passport_jwt_1.ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
    }, async (jwtPayload, done) => {
        try {
            const user = await app.prisma.user.findUnique({
                where: { id: jwtPayload.id },
                include: { userRoles: true },
            });
            if (!user || !user.isActive) {
                return done(null, false);
            }
            const roles = user.userRoles.map((ur) => ur.role);
            const { password, userRoles, ...safeUser } = user;
            const userWithRoles = { ...safeUser, roles };
            return done(null, userWithRoles);
        }
        catch (error) {
            return done(error, false);
        }
    }));
    // Sérialisation/Désérialisation
    passport_1.default.serializeUser((user, done) => {
        done(null, user.id);
    });
    passport_1.default.deserializeUser(async (id, done) => {
        try {
            const user = await app.prisma.user.findUnique({
                where: { id },
                include: { userRoles: true },
            });
            if (user) {
                const roles = user.userRoles.map((ur) => ur.role);
                const { password, userRoles, ...safeUser } = user;
                const userWithRoles = { ...safeUser, roles };
                done(null, userWithRoles);
            }
            else {
                done(null, false);
            }
        }
        catch (error) {
            done(error, false);
        }
    });
}
