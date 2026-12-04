"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const node_path_1 = __importDefault(require("node:path"));
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config({ path: node_path_1.default.resolve(__dirname, '../../../../.env') });
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(['development', 'test', 'production']).default('development'),
    PORT: zod_1.z.coerce.number().int().positive().default(4000),
    HOST: zod_1.z.string().default('127.0.0.1'),
    TRUST_PROXY: zod_1.z
        .string()
        .optional()
        .transform((v) => v === 'true'),
    COOKIE_SECURE: zod_1.z
        .string()
        .optional()
        .transform((v) => v === 'true'),
    DATABASE_URL: zod_1.z.string().min(10),
    SESSION_SECRET: zod_1.z.string().min(32),
    CSRF_SECRET: zod_1.z.string().min(32),
    APP_ORIGIN: zod_1.z.string().default('http://localhost:5173'),
    ALLOWED_ORIGINS: zod_1.z
        .string()
        .default('http://localhost:5173,http://127.0.0.1:5173,http://localhost:4000')
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}
exports.env = {
    ...parsed.data,
    allowedOrigins: parsed.data.ALLOWED_ORIGINS.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
};
if (exports.env.NODE_ENV === 'production' &&
    (exports.env.SESSION_SECRET.includes('change-me') || exports.env.CSRF_SECRET.includes('change-me'))) {
    throw new Error('Refusing to boot in production with placeholder SESSION_SECRET or CSRF_SECRET');
}
