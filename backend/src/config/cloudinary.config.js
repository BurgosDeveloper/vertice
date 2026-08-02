import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export const uploadToCloudinary = async (filePath, folder = 'gymapp') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'auto'
    });
    return { url: result.secure_url, publicId: result.public_id };
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    throw new Error('Error al subir el archivo a Cloudinary.');
  }
};

export const deleteFromCloudinary = async (url) => {
  if (!url || typeof url !== 'string' || !url.includes('cloudinary.com')) {
    return;
  }
  try {
    const isVideo = url.includes('/video/upload/');
    const resource_type = isVideo ? 'video' : 'image';

    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex === -1) return;

    let pathAfterUpload = url.substring(uploadIndex + 8);
    pathAfterUpload = pathAfterUpload.replace(/^v\d+\//, '');

    const lastDotIndex = pathAfterUpload.lastIndexOf('.');
    const publicId = lastDotIndex !== -1 ? pathAfterUpload.substring(0, lastDotIndex) : pathAfterUpload;

    if (publicId) {
      const res = await cloudinary.uploader.destroy(publicId, { resource_type, invalidate: true });
      console.log(`🗑️ Eliminado de Cloudinary (${resource_type}): ${publicId}`, res);
    }
  } catch (err) {
    console.warn('⚠️ No se pudo eliminar archivo de Cloudinary:', err.message);
  }
};

export default cloudinary;
