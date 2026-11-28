const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('./cloudinary');

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'renthub/items',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
  },
});

const uploadItemImages = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
}).array('images', 6);

module.exports = { uploadItemImages };
