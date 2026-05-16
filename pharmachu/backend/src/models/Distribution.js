import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Distribution - Distributions programmes spéciaux aux patients
 */
const Distribution = sequelize.define('Distribution', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  numero: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  stockId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Stocks',
      key: 'id'
    }
  },
  patientId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Patients',
      key: 'id'
    }
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  programme: {
    type: DataTypes.ENUM('urgence', 'covid', 'sida', 'don', 'palu', 'secours'),
    allowNull: false
  },
  quantite: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  dateDistribution: {
    type: DataTypes.DATE,
    allowNull: false
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'distributions',
  indexes: [
    { fields: ['numero'] },
    { fields: ['stockId'] },
    { fields: ['patientId'] },
    { fields: ['programme'] }
  ]
});

export default Distribution;
