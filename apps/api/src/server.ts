import { env } from './config/env';
import { prisma } from './db/prisma';
import { buildApp } from './app';

async function main() {
  const app = await buildApp();

  const shutdown = async () => {
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: env.PORT, host: env.HOST });
  console.log(`HarborStone Transport API listening on http://${env.HOST}:${env.PORT}`);
}

main().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
