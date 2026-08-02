import prisma from '../config/db.js';
import { deleteFromCloudinary } from '../config/cloudinary.config.js';

export const createProduct = async (req, res) => {
  const { name, description, price, stock, imageUrl } = req.body;
  try {
    const product = await prisma.product.create({
      data: { name, description, price, stock, imageUrl }
    });
    return res.status(201).json({ status: 'success', data: product });
  } catch (error) {
    console.error('Error creating product:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al crear el producto.' });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { name: 'asc' }
    });
    return res.status(200).json({ status: 'success', data: products });
  } catch (error) {
    console.error('Error fetching products:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener los productos.' });
  }
};

export const getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await prisma.product.findUnique({
      where: { id }
    });
    if (!product) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado.' });
    }
    return res.status(200).json({ status: 'success', data: product });
  } catch (error) {
    console.error('Error fetching product:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener el producto.' });
  }
};

export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, description, price, stock, imageUrl } = req.body;
  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado.' });
    }

    if (imageUrl && existing.imageUrl && existing.imageUrl !== imageUrl) {
      await deleteFromCloudinary(existing.imageUrl);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { name, description, price, stock, imageUrl }
    });
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error updating product:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar el producto.' });
  }
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado.' });
    }

    if (existing.imageUrl) await deleteFromCloudinary(existing.imageUrl);

    await prisma.product.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Producto eliminado correctamente.' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar el producto.' });
  }
};
