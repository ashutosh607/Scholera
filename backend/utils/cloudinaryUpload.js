const cloudinary = require('../config/cloudinary');

/**
 * Upload a file buffer to Cloudinary using upload_stream.
 * @param {Buffer} buffer - File buffer from multer memoryStorage.
 * @param {object} [options] - Cloudinary upload options (e.g., folder, resource_type).
 * @returns {Promise<object>} Cloudinary upload result.
 */
const uploadToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: 'scholera',
      resource_type: 'auto',
      ...options,
    };

    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });
};

/**
 * Delete an asset from Cloudinary by public_id.
 * @param {string} publicId - Cloudinary public_id.
 * @param {string} [resourceType='image'] - Resource type ('image', 'video', 'raw').
 * @returns {Promise<object>} Cloudinary destroy result.
 */
const deleteFromCloudinary = (publicId, resourceType = 'image') => {
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};

module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
};
