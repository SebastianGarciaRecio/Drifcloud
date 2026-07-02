const { body, param, validationResult } = require('express-validator');
const Usuario = require('../models/user');
const Folder = require('../models/folder');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
const crypto = require('crypto');

module.exports = {
    async createUser(req, res) {
        try {
            await body('tipo').isIn(['registrado', 'invitado']).run(req);
            const tipoErrors = validationResult(req);
            if (!tipoErrors.isEmpty()) {
                return res.status(400).json({ errors: tipoErrors.array() });
            }

            const { tipo } = req.body;

            if (tipo === 'invitado') {
                const uuid = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
                const timestamp = Date.now().toString(36).slice(-6);
                const randomPart = Math.random().toString(36).substring(2, 8);
                const nombreAleatorio = `invitado_${uuid}_${timestamp}_${randomPart}`;

                const user = await Usuario.create({
                    nombre: nombreAleatorio,
                    email: null,
                    password: "",
                    rol: "user",
                    imagenPerfil: null,
                    tipo: "invitado"
                });

                return res.status(201).json(user);
            }

            // tipo === 'registrado'
            await Promise.all([
                body('email').isEmail().run(req),
                body('password').isLength({ min: 6 }).run(req),
                body('nombre').optional().isLength({ max: 100 }).run(req),
                body('imagenPerfil').optional().isLength({ max: 255 }).run(req)
            ]);

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password, nombre, imagenPerfil } = req.body;
            const user = await Usuario.create({
                nombre: nombre || null,
                email,
                password,
                rol: "user",
                imagenPerfil,
                tipo: 'registrado'
            });

            const clave = crypto.randomBytes(4).toString('hex').toUpperCase();
            const carpetaPrincipal = await Folder.create({
                name: nombre || `Carpeta de ${email}`,
                userId: user.id,
                tipo: 'PRINCIPAL',
                visibilidad: 'PRIVADA',
                clave
            });

            res.status(201).json({ ...user.toJSON(), carpetaPrincipal });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async loginUser(req, res) {
        try {
            await Promise.all([
                body('email').isEmail().run(req),
                body('password').isLength({ min: 6 }).run(req)
            ]);

            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            const { email, password } = req.body;
            const user = await Usuario.findOne({ where: { email, password } });
            if (!user) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
            res.json(user);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async logoutUser(req, res) {
        try {
            if (req.session) {
                req.session.destroy(err => {
                    if (err) {
                        return res.status(500).json({ error: 'Could not log out. Please try again.' });
                    } else {
                        return res.json({ message: 'Logout successful' });
                    }
                });
            } else {
                return res.status(400).json({ error: 'No active session found' });
            }
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};