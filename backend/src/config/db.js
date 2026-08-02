import { PrismaClient } from '@prisma/client';

const getSanitizedUrl = (url) => {
  if (!url) return url;
  return url.trim().replace(/^["']|["']$/g, '');
};

const databaseUrl = getSanitizedUrl(process.env.DATABASE_URL);

if (!databaseUrl || (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://'))) {
  console.error('❌ Error de Configuración de Base de Datos: DATABASE_URL no es una URL de PostgreSQL válida.');
  console.error('Valor actual detectado:', databaseUrl ? `"${databaseUrl.substring(0, 15)}..."` : 'undefined / no configurada');
}

const prismaOptions = {};
if (databaseUrl) {
  prismaOptions.datasources = {
    db: {
      url: databaseUrl
    }
  };
}

let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient(prismaOptions);
} else {
  if (!global.prisma) {
    global.prisma = new PrismaClient(prismaOptions);
  }
  prisma = global.prisma;
}

export default prisma;

