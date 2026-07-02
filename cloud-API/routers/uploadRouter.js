const express = require('express');
const multer = require('multer');
const path = require('path');
const fileController = require('../controllers/fileController');
require('../models/relacion.js');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// Endpoint para subir archivos y guardarlos en BD
router.post('/upload', upload.single('file'), fileController.uploadFile);

module.exports = router;