const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require('../utils/cloudinaryUpload');

const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const folder = req.body.folder || 'scholera';
    const result = await uploadToCloudinary(req.file.buffer, { folder });

    return res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to upload file to Cloudinary',
      error: error.message,
    });
  }
};

const deleteFile = async (req, res) => {
  try {
    const { publicId, resourceType = 'image' } = req.body;

    if (!publicId) {
      return res.status(400).json({ message: 'publicId is required' });
    }

    const result = await deleteFromCloudinary(publicId, resourceType);

    return res.json({ result });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to delete file from Cloudinary',
      error: error.message,
    });
  }
};

module.exports = {
  uploadFile,
  deleteFile,
};
