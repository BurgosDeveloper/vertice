import prisma from '../config/db.js';
import { deleteFromCloudinary } from '../config/cloudinary.config.js';

export const createFood = async (req, res) => {
  const { name, recipe, ingredients, description, advantages, price, isAvailable, category, imageUrl } = req.body;
  try {
    const food = await prisma.food.create({
      data: { name, recipe, ingredients, description, advantages, price, isAvailable, category, imageUrl }
    });
    return res.status(201).json({ status: 'success', data: food });
  } catch (error) {
    console.error('Error creating food:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al crear la comida.' });
  }
};

export const getFoods = async (req, res) => {
  try {
    const foods = await prisma.food.findMany({
      orderBy: { name: 'asc' }
    });
    return res.status(200).json({ status: 'success', data: foods });
  } catch (error) {
    console.error('Error fetching foods:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener las comidas.' });
  }
};

export const getFoodById = async (req, res) => {
  const { id } = req.params;
  try {
    const food = await prisma.food.findUnique({
      where: { id }
    });
    if (!food) {
      return res.status(404).json({ status: 'error', message: 'Comida no encontrada.' });
    }
    return res.status(200).json({ status: 'success', data: food });
  } catch (error) {
    console.error('Error fetching food:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener la comida.' });
  }
};

export const updateFood = async (req, res) => {
  const { id } = req.params;
  const { name, recipe, ingredients, description, advantages, price, isAvailable, category, imageUrl } = req.body;
  try {
    const existing = await prisma.food.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Comida no encontrada.' });
    }

    if (imageUrl && existing.imageUrl && existing.imageUrl !== imageUrl) {
      await deleteFromCloudinary(existing.imageUrl);
    }

    const updated = await prisma.food.update({
      where: { id },
      data: { name, recipe, ingredients, description, advantages, price, isAvailable, category, imageUrl }
    });
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error updating food:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar la comida.' });
  }
};

export const deleteFood = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.food.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Comida no encontrada.' });
    }

    if (existing.imageUrl) await deleteFromCloudinary(existing.imageUrl);

    await prisma.food.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Comida eliminada correctamente.' });
  } catch (error) {
    console.error('Error deleting food:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar la comida.' });
  }
};
