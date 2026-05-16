import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Service Hospitalier
 */
const Service = sequelize.define('Service', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  code: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
    validate: {
      len: { args: [2, 10], msg: 'Le code doit contenir entre 2 et 10 caractères' }
    }
  },
  nom: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'services',
  indexes: [
    { fields: ['code'] }
  ]
});

export default Service;
