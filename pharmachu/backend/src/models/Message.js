import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Message - Messagerie interne entre rôles
 */
const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  expediteurId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  destinataireId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  sujet: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  contenu: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  estLu: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  dateLecture: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'messages',
  indexes: [
    { fields: ['expediteurId'] },
    { fields: ['destinataireId'] },
    { fields: ['estLu'] }
  ]
});

export default Message;
