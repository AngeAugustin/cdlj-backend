"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/server.ts
const app_1 = require("./app");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const start = async () => {
    try {
        const port = process.env.PORT || 3000;
        const host = '0.0.0.0';
        await app_1.app.listen({ port: Number(port), host });
        console.log(`🚀 Server running on http://localhost:${port}`);
    }
    catch (err) {
        app_1.app.log.error(err);
        process.exit(1);
    }
};
start();
