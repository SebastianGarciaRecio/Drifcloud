const {body, param, validationResult} = require('express-validator');
const File = require('../models/file.js');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

const getFileType = (filename) => {
    const ext = path.extname(filename).toLowerCase();
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    const videoExts = ['.mp4', '.avi', '.mov', '.mkv', '.flv', '.wmv'];
    const docExts = ['.pdf', '.doc', '.docx', '.txt', '.xlsx', '.xls', '.ppt', '.pptx'];

    if (imageExts.includes(ext)) return 'image';
    if (videoExts.includes(ext)) return 'video';
    if (docExts.includes(ext)) return 'document';
    return 'document';
};

module.exports = {
    async uploadFile(req, res) {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No se subió ningún archivo' });
            }

            const { userId, folderId } = req.body;

            if (!userId) {
                return res.status(400).json({ error: 'userId es requerido' });
            }

            const fileType = getFileType(req.file.originalname);
            const fileUrl = `/uploads/${req.file.filename}`;
            const fileSize = req.file.size;

            const newFile = await File.create({
                name: req.file.originalname,
                URL_file: fileUrl,
                type: fileType,
                size: fileSize,
                userId: parseInt(userId),
                folderId: folderId ? parseInt(folderId) : null,
                papelera: 'No'
            });

            res.status(201).json({
                message: 'Archivo subido correctamente',
                file: newFile
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async createFile(req, res) {
        try {
            await Promise.all([
                body('name').isLength({ min: 1 }).run(req),
                body('URL_file').isLength({ min: 1 }).run(req),
                body('type').isIn(['video', 'image', 'document']).run(req),
                body('size').isInt().run(req),
                body('userId').isInt().run(req),
                body('folderId').optional().isInt().run(req)
            ]);

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { name, URL_file, type, size, userId, folderId } = req.body;
            const file = await File.create({ name, URL_file, type, size, userId, folderId, papelera: 'No' });

            res.status(201).json(file);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async deleteFile(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const file = await File.findByPk(id);

            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }

            await file.destroy();
            res.json({ message: 'File deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async updateFile(req, res) {
        try {
            await Promise.all([
                param('id').isInt().run(req),
                body('name').optional().isLength({ min: 1 }).run(req),
                body('URL_file').optional().isLength({ min: 1 }).run(req),
                body('type').optional().isIn(['video', 'image', 'document']).run(req),
                body('size').optional().isInt().run(req),
                body('userId').optional().isInt().run(req),
                body('folderId').optional().isInt().run(req)
            ]);

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const { name, URL_file, type, size, userId, folderId } = req.body;
            const file = await File.findByPk(id);

            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }

            const updateData = {};
            if (name !== undefined) updateData.name = name;
            if (URL_file !== undefined) updateData.URL_file = URL_file;
            if (type !== undefined) updateData.type = type;
            if (size !== undefined) updateData.size = size;
            if (userId !== undefined) updateData.userId = userId;
            if (folderId !== undefined) updateData.folderId = folderId;

            await file.update(updateData);
            res.json(file);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async moveFileToTrash(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const file = await File.findByPk(id);

            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }

            await file.update({ papelera: 'Si' });
            res.json({ message: 'File moved to trash', file });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async downloadFile(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const file = await File.findByPk(id);

            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }

            const filePath = path.join(__dirname, '../public', file.URL_file);
            if (!fs.existsSync(filePath)) {
                return res.status(404).json({ error: 'File not found on disk' });
            }

            res.download(filePath, file.name);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async restoreFile(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const file = await File.findByPk(id);
            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }
            await file.update({ papelera: 'No' });
            res.json({ message: 'File restored', file });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async permanentDeleteFile(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const file = await File.findByPk(id);
            if (!file) {
                return res.status(404).json({ error: 'File not found' });
            }

            const filePath = path.join(__dirname, '../public', file.URL_file);
            try { fs.unlinkSync(filePath); } catch (e) {}
            await file.destroy();
            res.json({ message: 'File permanently deleted' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}