require('dotenv').config();

const { Sequelize } = require('sequelize');

let sequelize;

if (process.env.DATABASE_URL) {
    // Producción: PostgreSQL en Render
    sequelize = new Sequelize(process.env.DATABASE_URL, {
        dialect: 'postgres',
        dialectOptions: {
            ssl: { require: true, rejectUnauthorized: false }
        },
        pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
        logging: false
    });
} else {
    // Desarrollo: SQLite local
    sequelize = new Sequelize({
        dialect: process.env.DB_DIALECT || 'sqlite',
        storage: process.env.DB_STORAGE || './database.sqlite',
        logging: false
    });
}

module.exports = sequelize;
