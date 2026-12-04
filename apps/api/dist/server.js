"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("./config/env");
const prisma_1 = require("./db/prisma");
const app_1 = require("./app");
async function main() {
    const app = await (0, app_1.buildApp)();
    const shutdown = async () => {
        await app.close();
        await prisma_1.prisma.$disconnect();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    await app.listen({ port: env_1.env.PORT, host: env_1.env.HOST });
    console.log(`HarborStone Transport API listening on http://${env_1.env.HOST}:${env_1.env.PORT}`);
}
main().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
});
