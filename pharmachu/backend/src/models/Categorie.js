import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Catégorie - 22 catégories médicales
 */
const Categorie = sequelize.define('Categorie', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  code: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true
  },
  nom: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'categories',
  indexes: [
    { fields: ['code'] }
  ]
});

export default Categorie;
