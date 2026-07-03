require("dotenv").config();
const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();

const { Op } = require('sequelize');
const Folder = require('./models/folder');
const File = require('./models/file');
const sequelize = require('./config/database');
const cloudRouter = require('./routers/cloud-router');
const uploadRouter = require('./routers/uploadRouter');

// Cargar asociaciones de modelos
require('./models/relacion.js');

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET || 'tu_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 1000 * 60 * 60 * 24
    }
}));

// Servir archivos estáticos
app.use(express.static('public'));

// Crear carpeta uploads si no existe
const uploadsDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Rutas
app.use('/api', cloudRouter);
app.use('/api', uploadRouter);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Servidor funcionando' });
});

// Sincronizar base de datos e iniciar servidor
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await sequelize.authenticate();
        console.log('✓ Base de datos conectada');
        
        try {
            await sequelize.sync({ alter: true });
        } catch {
            console.log('→ alter falló, usando sync básico');
            await sequelize.sync();
        }
        console.log('✓ Modelos sincronizados');

        await Folder.update({ papelera: 'No' }, { where: { papelera: { [Op.is]: null } } });
        await File.update({ papelera: 'No' }, { where: { papelera: { [Op.is]: null } } });
        console.log('✓ Datos de papelera migrados');

        const folderGlobal = await Folder.findOne({ where: { name: 'Drifcloud', userId: null } });
        if (!folderGlobal) {
            await Folder.create({
                name: 'Drifcloud',
                userId: null,
                tipo: 'PRINCIPAL',
                visibilidad: 'PUBLICA'
            });
            console.log('✓ Folder global Drifcloud creado');
        } else {
            console.log('✓ Folder global Drifcloud ya existe');
        }
        
        app.listen(PORT, () => {
            console.log(`✓ Servidor ejecutándose en puerto ${PORT}`);
            console.log(`✓ URL: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('✗ Error al iniciar:', error.message);
        process.exit(1);
    }
}

startServer();