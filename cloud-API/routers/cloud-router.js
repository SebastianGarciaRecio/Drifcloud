const express = require('express');
const router = express.Router();
const folderController = require('../controllers/folderController');
const fileController = require('../controllers/fileController');
const usuarioController = require('../controllers/usuarioController');

// Rutas para usuarios
router.post('/usuarios', usuarioController.createUser);
router.post('/usuarios/login', usuarioController.loginUser);
router.post('/usuarios/logout', usuarioController.logoutUser);

// Rutas para carpetas
router.post('/carpetas', folderController.createFolder);
router.get('/carpetas/:id', folderController.getFolderById);
router.get('/carpetas/:id/contents', folderController.getFolderContents);
router.get('/usuarios/:userId/carpeta-principal', folderController.getPrincipalPublicFolder);
router.put('/carpetas/:id', folderController.updateFolder);
router.delete('/carpetas/:id', folderController.deleteFolder);
router.patch('/carpetas/:id/papelera', folderController.moveFolderToTrash);
router.patch('/carpetas/:id/restaurar', folderController.restoreFolder);
router.delete('/carpetas/:id/permanente', folderController.permanentDeleteFolder);
router.get('/carpetas/:id/download', folderController.downloadFolderAsZip);

// Rutas para archivos
router.post('/archivos', fileController.createFile);
router.put('/archivos/:id', fileController.updateFile);
router.delete('/archivos/:id', fileController.deleteFile);
router.patch('/archivos/:id/papelera', fileController.moveFileToTrash);
router.patch('/archivos/:id/restaurar', fileController.restoreFile);
router.delete('/archivos/:id/permanente', fileController.permanentDeleteFile);
router.get('/archivos/:id/download', fileController.downloadFile);

// Carpeta principal privada
router.get('/usuarios/:userId/carpeta-principal-privada', folderController.getPrincipalPrivateFolder);

// Unirse a carpeta por clave
router.post('/carpetas/unirse', folderController.joinFolderByKey);

// Papelera
router.get('/papelera/:userId', folderController.getTrashItems);

// Búsqueda global
router.post('/buscar', folderController.searchFoldersAndFiles);

module.exports = router;