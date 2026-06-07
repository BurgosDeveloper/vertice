import { uploadToCloudinary } from '../config/cloudinary.config.js';
import fs from 'fs';

export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: 'error', message: 'No se proporcionó ningún archivo de imagen.' });
    }

    const result = await uploadToCloudinary(req.file.path, 'vertice/images');

    // Remove temp file
    fs.unlink(req.file.path, (err) => {
      if (err) console.warn('Could not remove temp file:', err);
    });

    return res.status(200).json({
      status: 'success',
      data: { url: result.url, publicId: result.publicId }
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Error al subir la imagen.' });
  }
};

export const uploadVideo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: 'error', message: 'No se proporcionó ningún archivo de video.' });
    }

    const result = await uploadToCloudinary(req.file.path, 'vertice/videos');

    // Remove temp file
    fs.unlink(req.file.path, (err) => {
      if (err) console.warn('Could not remove temp file:', err);
    });

    return res.status(200).json({
      status: 'success',
      data: { url: result.url, publicId: result.publicId }
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Error al subir el video.' });
  }
};
