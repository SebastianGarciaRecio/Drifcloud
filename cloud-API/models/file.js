const {Sequelize, DataTypes} = require('sequelize');
const sequelize = require('../config/database');

const file = sequelize.define('file', {

    ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    URL_file: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM("video", "image", "document"),
        allowNull: false
    },
    size: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    userId: {   
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    folderId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'folders',
            key: 'id'
        }
    },
    papelera: {
        type: DataTypes.ENUM("Si", "No"),
        allowNull: false,
        defaultValue: "No"
    }
}, {

    tableName: 'files',
    timestamps: false
});

module.exports = file;