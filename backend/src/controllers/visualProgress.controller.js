import prisma from '../config/db.js';
import { deleteFromCloudinary } from '../config/cloudinary.config.js';

export const createVisualProgress = async (req, res) => {
  const { weight, targetWeight, photoUrl, description } = req.body;
  const userId = req.user.id;

  try {
    if (weight === undefined || targetWeight === undefined || !photoUrl) {
      return res.status(400).json({ status: 'error', message: 'El peso actual, peso objetivo y la foto son obligatorios.' });
    }

    const record = await prisma.visualProgress.create({
      data: {
        userId,
        weight: parseFloat(weight),
        targetWeight: parseFloat(targetWeight),
        photoUrl,
        description: description || null
      }
    });

    return res.status(201).json({ status: 'success', data: record });
  } catch (error) {
    console.error('Error creating visual progress:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al registrar el progreso visual.' });
  }
};

export const getVisualProgress = async (req, res) => {
  let userId = req.user.id;

  if (req.query.userId && req.user.role === 'ADMIN') {
    userId = req.query.userId;
  }

  try {
    const records = await prisma.visualProgress.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json({ status: 'success', data: records });
  } catch (error) {
    console.error('Error fetching visual progress logs:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener los registros de progreso visual.' });
  }
};

export const deleteVisualProgress = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const existing = await prisma.visualProgress.findUnique({
      where: { id }
    });

    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Registro de progreso no encontrado.' });
    }

    // Only owners or admin can delete
    if (existing.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ status: 'error', message: 'No tiene permiso para eliminar este registro.' });
    }

    if (existing.photoUrl) {
      await deleteFromCloudinary(existing.photoUrl);
    }

    await prisma.visualProgress.delete({
      where: { id }
    });

    return res.status(200).json({ status: 'success', message: 'Registro eliminado correctamente.' });
  } catch (error) {
    console.error('Error deleting visual progress:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar el registro de progreso.' });
  }
};
