import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Utilisateur
 * Rôles: admin, grand_stock, petit_stock, dispensateur, vendeur, prescripteur
 */
const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      len: { args: [3, 50], msg: 'Le nom d\'utilisateur doit contenir entre 3 et 50 caractères' }
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  lastName: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM(
      'admin',
      'grand_stock',
      'petit_stock',
      'dispensateur',
      'vendeur',
      'prescripteur'
    ),
    allowNull: false,
    defaultValue: 'dispensateur'
  },
  matricule: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true
  },
  telephone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  serviceId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Services',
      key: 'id'
    }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true
  },
  refreshToken: {
    type: DataTypes.STRING(500),
    allowNull: true
  }
}, {
  tableName: 'users',
  indexes: [
    { fields: ['username'] },
    { fields: ['email'] },
    { fields: ['role'] },
    { fields: ['serviceId'] }
  ]
});

export default User;
