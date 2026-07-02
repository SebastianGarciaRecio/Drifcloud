const {body, param, validationResult} = require('express-validator');
const Folder = require('../models/folder.js');
const File = require('../models/file.js');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const path = require('path');
const { ZipArchive } = require('archiver');
require('../models/relacion.js');

module.exports = {

    async createFolder(req, res) {
        try {
            await Promise.all([
                body('nombre').isLength({ min: 1 }).run(req),
                body('idUsuario').isInt().run(req),
                body('tipo').optional().isIn(['PRINCIPAL', 'COMUN']).run(req),
                body('visibilidad').optional().isIn(['PUBLICA', 'PRIVADA']).run(req),
                body('parentFolderId').optional({ values: 'null' }).isInt().run(req)
            ]);
            const { nombre, idUsuario, tipo = 'COMUN', visibilidad = 'PRIVADA', parentFolderId } = req.body;
            const folder = await Folder.create({ name: nombre, userId: idUsuario, tipo, visibilidad, parentFolderId });
            res.status(201).json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async getFolderById(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }
            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async getFolderContents(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;

            const folder = await Folder.findByPk(id, {
                include: [
                    {
                        association: 'subfolders',
                        required: false,
                        attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera']
                    },
                    {
                        model: File,
                        required: false,
                        attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera', 'folderId']
                    }
                ]
            });

            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async deleteFolder(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }
            await folder.destroy();
            res.json({ message: 'Folder deleted successfully' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async updateFolder(req, res) {
        try {
            await Promise.all([
                param('id').isInt().run(req),
                body('nombre').optional().isLength({ min: 1 }).run(req),
                body('tipo').optional().isIn(['PRINCIPAL', 'COMUN']).run(req),
                body('visibilidad').optional().isIn(['PUBLICA', 'PRIVADA']).run(req)
            ]);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const { nombre, tipo, visibilidad } = req.body;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }
            const updateData = {};
            if (nombre !== undefined) updateData.name = nombre;
            if (tipo) updateData.tipo = tipo;
            if (visibilidad) updateData.visibilidad = visibilidad;
            await folder.update(updateData);
            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async searchFoldersAndFiles(req, res) {
        try {
            await body('query').isLength({ min: 1 }).run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { query, folderId } = req.body;

            const searchCondition = {
                [Op.like]: `%${query}%`
            };

            const folderCondition = { name: searchCondition };
            const fileCondition = { name: searchCondition };

            if (folderId) {
                const getAllDescendantIds = async (parentId) => {
                    const ids = [parentId];
                    const subs = await Folder.findAll({
                        where: { parentFolderId: parentId },
                        attributes: ['id']
                    });
                    for (const sub of subs) {
                        const descendantIds = await getAllDescendantIds(sub.id);
                        ids.push(...descendantIds);
                    }
                    return ids;
                };

                const folderIds = await getAllDescendantIds(folderId);
                folderCondition.id = { [Op.in]: folderIds };
                fileCondition.folderId = { [Op.in]: folderIds };
            }

            console.log(`[SEARCH] query="${query}" folderId=${folderId}`);

            const [folders, files] = await Promise.all([
                Folder.findAll({
                    where: folderCondition,
                    attributes: ['id', 'name', 'userId', 'parentFolderId', 'papelera'],
                    limit: 50
                }),
                File.findAll({
                    where: fileCondition,
                    attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera', 'folderId'],
                    limit: 50
                })
            ]);

            console.log(`[SEARCH] found ${folders.length} folders, ${files.length} files`);

            res.json({
                query,
                results: { folders, files },
                totalResults: folders.length + files.length
            });
        } catch (error) {
            console.error('[SEARCH ERROR]', error.message);
            res.status(500).json({ error: error.message });
        }
    },

    async getPrincipalPublicFolder(req, res) {
        try {
            const { userId } = req.params;

            let folder = await Folder.findOne({
                where: {
                    userId: userId,
                    tipo: 'PRINCIPAL',
                    visibilidad: 'PUBLICA'
                },
                include: [
                    {
                        association: 'subfolders',
                        required: false,
                        attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera']
                    },
                    {
                        model: File,
                        required: false,
                        attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera']
                    }
                ]
            });

            if (!folder) {
                folder = await Folder.findOne({
                    where: {
                        userId: null,
                        tipo: 'PRINCIPAL',
                        visibilidad: 'PUBLICA'
                    },
                    include: [
                        {
                            association: 'subfolders',
                            required: false,
                            attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera']
                        },
                        {
                            model: File,
                            required: false,
                            attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera']
                        }
                    ]
                });
            }

            if (!folder) {
                return res.status(404).json({ error: 'No principal public folder found' });
            }

            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async moveFolderToTrash(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const setFolderAndDescendantsTrash = async (folderId) => {
                await File.update({ papelera: 'Si' }, { where: { folderId } });
                const subs = await Folder.findAll({ where: { parentFolderId: folderId } });
                for (const sub of subs) {
                    await setFolderAndDescendantsTrash(sub.id);
                }
                await Folder.update({ papelera: 'Si' }, { where: { id: folderId } });
            };

            await setFolderAndDescendantsTrash(id);
            res.json({ message: 'Folder and contents moved to trash', folder });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async getPrincipalPrivateFolder(req, res) {
        try {
            const { userId } = req.params;

            const folder = await Folder.findOne({
                where: {
                    userId: userId,
                    tipo: 'PRINCIPAL',
                    visibilidad: 'PRIVADA'
                },
                include: [
                    {
                        association: 'subfolders',
                        required: false,
                        attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera', 'clave']
                    },
                    {
                        model: File,
                        required: false,
                        attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera']
                    }
                ]
            });

            if (!folder) {
                return res.status(404).json({ error: 'No se encontró la carpeta principal privada' });
            }

            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async joinFolderByKey(req, res) {
        try {
            await Promise.all([
                body('clave').isLength({ min: 1 }).run(req),
                body('userId').isInt().run(req)
            ]);

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { clave, userId } = req.body;

            const folder = await Folder.findOne({
                where: {
                    clave: clave.toUpperCase(),
                    papelera: 'No'
                },
                include: [
                    {
                        association: 'subfolders',
                        required: false,
                        attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera']
                    },
                    {
                        model: File,
                        required: false,
                        attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera']
                    }
                ]
            });

            if (!folder) {
                return res.status(404).json({ error: 'No se encontró ninguna carpeta con esa clave' });
            }

            res.json(folder);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async getTrashItems(req, res) {
        try {
            const [folders, files] = await Promise.all([
                Folder.findAll({
                    where: { papelera: 'Si' },
                    attributes: ['id', 'name', 'userId', 'parentFolderId', 'tipo', 'visibilidad', 'papelera']
                }),
                File.findAll({
                    where: { papelera: 'Si' },
                    attributes: ['ID', 'name', 'URL_file', 'type', 'size', 'userId', 'papelera', 'folderId']
                })
            ]);

            res.json({ folders, files });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async downloadFolderAsZip(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const archive = new ZipArchive({ zlib: { level: 9 } });

            archive.on('error', (err) => {
                if (!res.headersSent) {
                    res.status(500).json({ error: err.message });
                }
            });

            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', `attachment; filename="${folder.name}.zip"`);
            archive.pipe(res);

            const addFilesToArchive = async (folderId, basePath, visited) => {
                if (visited.has(folderId)) return;
                visited.add(folderId);

                const files = await File.findAll({
                    where: { folderId, papelera: 'No' },
                    attributes: ['name', 'URL_file']
                });

                for (const file of files) {
                    const filePath = path.join(__dirname, '../public', file.URL_file);
                    if (require('fs').existsSync(filePath)) {
                        archive.file(filePath, { name: path.join(basePath, file.name) });
                    }
                }

                const subfolders = await Folder.findAll({
                    where: { parentFolderId: folderId, papelera: 'No' },
                    attributes: ['id', 'name']
                });

                for (const sub of subfolders) {
                    const subPath = path.join(basePath, sub.name);
                    archive.append('', { name: subPath + '/' });
                    await addFilesToArchive(sub.id, subPath, visited);
                }
            };

            await addFilesToArchive(id, folder.name, new Set());
            archive.finalize();
        } catch (error) {
            if (!res.headersSent) {
                res.status(500).json({ error: error.message });
            }
        }
    },

    async restoreFolder(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const setFolderAndDescendantsRestore = async (folderId) => {
                await File.update({ papelera: 'No' }, { where: { folderId } });
                const subs = await Folder.findAll({ where: { parentFolderId: folderId } });
                for (const sub of subs) {
                    await setFolderAndDescendantsRestore(sub.id);
                }
                await Folder.update({ papelera: 'No' }, { where: { id: folderId } });
            };

            await setFolderAndDescendantsRestore(id);
            res.json({ message: 'Folder and contents restored', folder });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async permanentDeleteFolder(req, res) {
        try {
            await param('id').isInt().run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { id } = req.params;
            const folder = await Folder.findByPk(id);
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const deleteFolderRecursive = async (folderId) => {
                const files = await File.findAll({ where: { folderId } });
                for (const file of files) {
                    const filePath = path.join(__dirname, '../public', file.URL_file);
                    try { require('fs').unlinkSync(filePath); } catch (e) {}
                    await file.destroy();
                }

                const subs = await Folder.findAll({ where: { parentFolderId: folderId } });
                for (const sub of subs) {
                    await deleteFolderRecursive(sub.id);
                }
                await Folder.destroy({ where: { id: folderId } });
            };

            await deleteFolderRecursive(id);
            res.json({ message: 'Folder permanently deleted' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

}