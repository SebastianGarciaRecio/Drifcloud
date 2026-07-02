const Usuario = require('./user');
const Folder = require('./folder');
const File = require('./file');

// Definir relaciones
Usuario.hasMany(Folder, { foreignKey: 'userId' });
Folder.belongsTo(Usuario, { foreignKey: 'userId' });


Usuario.hasMany(File, { foreignKey: 'userId' });
File.belongsTo(Usuario, { foreignKey: 'userId' });

Folder.hasMany(File, { foreignKey: 'folderId' });
File.belongsTo(Folder, { foreignKey: 'folderId' });

module.exports = {
    Usuario,
    Folder,
    File
};