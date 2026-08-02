import prisma from '../config/db.js';
import { deleteFromCloudinary } from '../config/cloudinary.config.js';

export const createWorkout = async (req, res) => {
  const { title, description, videoUrl, imageUrl, advantages, targetMuscle } = req.body;
  try {
    const workout = await prisma.workout.create({
      data: { title, description, videoUrl, imageUrl, advantages, targetMuscle }
    });
    return res.status(201).json({ status: 'success', data: workout });
  } catch (error) {
    console.error('Error creating workout:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al crear el ejercicio.' });
  }
};

export const getWorkouts = async (req, res) => {
  try {
    const workouts = await prisma.workout.findMany({
      orderBy: { title: 'asc' }
    });
    return res.status(200).json({ status: 'success', data: workouts });
  } catch (error) {
    console.error('Error fetching workouts:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener los ejercicios.' });
  }
};

export const getWorkoutById = async (req, res) => {
  const { id } = req.params;
  try {
    const workout = await prisma.workout.findUnique({
      where: { id }
    });
    if (!workout) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio no encontrado.' });
    }
    return res.status(200).json({ status: 'success', data: workout });
  } catch (error) {
    console.error('Error fetching workout:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener el ejercicio.' });
  }
};

export const updateWorkout = async (req, res) => {
  const { id } = req.params;
  const { title, description, videoUrl, imageUrl, advantages, targetMuscle } = req.body;
  try {
    const existing = await prisma.workout.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio no encontrado.' });
    }

    if (imageUrl && existing.imageUrl && existing.imageUrl !== imageUrl) {
      await deleteFromCloudinary(existing.imageUrl);
    }
    if (videoUrl && existing.videoUrl && existing.videoUrl !== videoUrl) {
      await deleteFromCloudinary(existing.videoUrl);
    }

    const updated = await prisma.workout.update({
      where: { id },
      data: { title, description, videoUrl, imageUrl, advantages, targetMuscle }
    });
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error updating workout:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar el ejercicio.' });
  }
};

export const deleteWorkout = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.workout.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio no encontrado.' });
    }

    if (existing.imageUrl) await deleteFromCloudinary(existing.imageUrl);
    if (existing.videoUrl) await deleteFromCloudinary(existing.videoUrl);

    await prisma.workout.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Ejercicio eliminado correctamente.' });
  } catch (error) {
    console.error('Error deleting workout:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar el ejercicio.' });
  }
};
