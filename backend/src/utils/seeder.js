import prisma from '../config/db.js';
import bcrypt from 'bcryptjs';

export const seedAdminAndKitchen = async () => {
  try {
    const adminEmail = 'admin@gym.com';
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      console.log('🌱 Creando usuario administrador por defecto...');
      const hashedPassword = await bcrypt.hash('admin1234', 12);
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: adminEmail, password: hashedPassword, role: 'ADMIN' }
        });
        await tx.profile.create({
          data: { userId: user.id, fullName: 'Administrador General', phone: '1234567890' }
        });
      });
      console.log('✅ Administrador creado correctamente en Neon.');
    }

    const kitchenEmail = 'kitchen@gym.com';
    const existingKitchen = await prisma.user.findUnique({ where: { email: kitchenEmail } });
    if (!existingKitchen) {
      console.log('🌱 Creando usuario de cocina por defecto...');
      const hashedPassword = await bcrypt.hash('kitchen1234', 12);
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: kitchenEmail, password: hashedPassword, role: 'KITCHEN' }
        });
        await tx.profile.create({
          data: { userId: user.id, fullName: 'Personal de Cocina', phone: '0987654321' }
        });
      });
      console.log('✅ Usuario de cocina creado en Neon.');
    }
  } catch (error) {
    console.error('❌ Error en el sembrado de base de datos:', error);
  }
};
