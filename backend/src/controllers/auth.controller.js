import prisma from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { deleteFromCloudinary } from '../config/cloudinary.config.js';

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};

export const register = async (req, res) => {
  const { email, password, role, fullName, phone, age, weight, height, additionalDetails } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ status: 'error', message: 'El correo ya está registrado.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role
        }
      });

      await tx.profile.create({
        data: {
          userId: user.id,
          fullName,
          phone,
          age: age ? parseInt(age) : null,
          weight: weight ? parseFloat(weight) : null,
          height: height ? parseFloat(height) : null,
          additionalDetails
        }
      });

      return user;
    });

    const token = generateToken(newUser);

    return res.status(201).json({
      status: 'success',
      token,
      user: { id: newUser.id, email: newUser.email, role: newUser.role }
    });

  } catch (error) {
    console.error('Error during registration:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true }
    });

    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Credenciales inválidas.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Credenciales inválidas.' });
    }

    const token = generateToken(user);

    return res.status(200).json({
      status: 'success',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile
      }
    });

  } catch (error) {
    console.error('Error during login:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { profile: true }
    });

    if (!user) {
      return res.status(404).json({ status: 'error', message: 'Usuario no encontrado.' });
    }

    return res.status(200).json({
      status: 'success',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.profile
      }
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
  }
};

export const getClients = async (req, res) => {
  try {
    const clients = await prisma.user.findMany({
      where: { role: 'CLIENT' },
      include: {
        profile: true,
        routinesAssigned: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({
      status: 'success',
      data: clients.map(c => ({
        id: c.id,
        email: c.email,
        fullName: c.profile?.fullName || 'Cliente Sin Nombre',
        profile: c.profile,
        routines: c.routinesAssigned
      }))
    });
  } catch (error) {
    console.error('Error fetching clients:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
  }
};

export const updateClient = async (req, res) => {
  const { id } = req.params;
  const { fullName, phone, age, weight, height, profilePictureUrl, password } = req.body;

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { profile: true }
    });

    if (!user || user.role !== 'CLIENT') {
      return res.status(404).json({ status: 'error', message: 'Cliente no encontrado.' });
    }

    if (profilePictureUrl && user.profile?.profilePictureUrl && user.profile.profilePictureUrl !== profilePictureUrl) {
      await deleteFromCloudinary(user.profile.profilePictureUrl);
    }

    // Update password if provided
    if (password && password.length >= 8) {
      const hashedPassword = await bcrypt.hash(password, 12);
      await prisma.user.update({
        where: { id },
        data: { password: hashedPassword }
      });
    }

    // Update profile
    const updatedProfile = await prisma.profile.update({
      where: { userId: id },
      data: {
        ...(fullName !== undefined && { fullName }),
        ...(phone !== undefined && { phone }),
        ...(age !== undefined && { age: age ? parseInt(age) : null }),
        ...(weight !== undefined && { weight: weight ? parseFloat(weight) : null }),
        ...(height !== undefined && { height: height ? parseFloat(height) : null }),
        ...(profilePictureUrl !== undefined && { profilePictureUrl })
      }
    });

    return res.status(200).json({
      status: 'success',
      data: {
        id: user.id,
        email: user.email,
        profile: updatedProfile
      }
    });
  } catch (error) {
    console.error('Error updating client:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar el cliente.' });
  }
};

export const deleteClient = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { profile: true }
    });

    if (!user || user.role !== 'CLIENT') {
      return res.status(404).json({ status: 'error', message: 'Cliente no encontrado.' });
    }

    if (user.profile?.profilePictureUrl) {
      await deleteFromCloudinary(user.profile.profilePictureUrl);
    }

    await prisma.user.delete({ where: { id } });

    return res.status(200).json({
      status: 'success',
      message: 'Cliente eliminado correctamente del sistema.'
    });
  } catch (error) {
    console.error('Error deleting client:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar el cliente.' });
  }
};
