const express = require('express');
const upload = require('../middleware/upload');
const { uploadFile, deleteFile } = require('../controllers/uploadController');

const router = express.Router();

router.post('/', upload.single('file'), uploadFile);
router.delete('/', deleteFile);

module.exports = router;
