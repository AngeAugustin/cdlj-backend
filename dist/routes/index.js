"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const auth_routes_1 = __importDefault(require("./auth.routes"));
const user_routes_1 = __importDefault(require("./user.routes"));
const lecteur_routes_1 = __importDefault(require("./lecteur.routes"));
const paroisse_routes_1 = __importDefault(require("./paroisse.routes"));
const vicariat_routes_1 = __importDefault(require("./vicariat.routes"));
const activite_routes_1 = __importDefault(require("./activite.routes"));
const assemblee_routes_1 = __importDefault(require("./assemblee.routes"));
const cotisation_routes_1 = __importDefault(require("./cotisation.routes"));
const grade_routes_1 = __importDefault(require("./grade.routes"));
const evaluation_routes_1 = __importDefault(require("./evaluation.routes"));
const dashboard_routes_1 = __importDefault(require("./dashboard.routes"));
const routes = async (fastify) => {
    // Route de test
    fastify.get('/', async (request, reply) => {
        return {
            message: 'API CDLJ WebApp',
            version: '1.0.0',
            timestamp: new Date().toISOString()
        };
    });
    // Enregistrement des routes
    fastify.register(auth_routes_1.default, { prefix: '/auth' });
    fastify.register(user_routes_1.default, { prefix: '/users' });
    fastify.register(lecteur_routes_1.default, { prefix: '/lecteurs' });
    fastify.register(paroisse_routes_1.default, { prefix: '/paroisses' });
    fastify.register(vicariat_routes_1.default, { prefix: '/vicariats' });
    fastify.register(activite_routes_1.default, { prefix: '/activites' });
    fastify.register(assemblee_routes_1.default, { prefix: '/assemblees' });
    fastify.register(cotisation_routes_1.default, { prefix: '/cotisations' });
    fastify.register(grade_routes_1.default, { prefix: '/grades' });
    fastify.register(evaluation_routes_1.default, { prefix: '/evaluations' });
    fastify.register(dashboard_routes_1.default, { prefix: '/dashboard' });
};
exports.default = routes;
