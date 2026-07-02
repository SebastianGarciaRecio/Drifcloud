const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Folder = sequelize.define('Folder', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    parentFolderId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'folders',
            key: 'id'
        }
    },
    tipo: {
        type: DataTypes.ENUM('PRINCIPAL', 'COMUN'),
        allowNull: false,
        defaultValue: 'COMUN'
    },
    visibilidad: {
        type: DataTypes.ENUM('PUBLICA', 'PRIVADA'),
        allowNull: false,
        defaultValue: 'PRIVADA'
    },
    papelera: {
        type: DataTypes.ENUM("Si", "No"),
        allowNull: false,
        defaultValue: "No"
    },
    clave: {
        type: DataTypes.STRING(20),
        allowNull: true
    }
}, {
    tableName: 'folders',
    timestamps: false
});

// Relación recursiva
Folder.hasMany(Folder, { as: 'subfolders', foreignKey: 'parentFolderId' });
Folder.belongsTo(Folder, { as: 'parentFolder', foreignKey: 'parentFolderId' });

module.exports = Folder;