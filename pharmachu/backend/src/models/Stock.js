import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Stock - Lot physique de médicaments
 * 3 niveaux: grand, petit, disp
 * Programmes spéciaux: urgence, covid, sida, don, palu, secours
 */
const Stock = sequelize.define('Stock', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  medicamentId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Medicaments',
      key: 'id'
    }
  },
  niveau: {
    type: DataTypes.ENUM('grand', 'petit', 'disp'),
    allowNull: false
  },
  lot: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  quantite: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  datePeremption: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  programme: {
    type: DataTypes.ENUM('urgence', 'covid', 'sida', 'don', 'palu', 'secours', null),
    allowNull: true,
    defaultValue: null
  },
  prixUnitaire: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  emplacement: {
    type: DataTypes.STRING(50),
    allowNull: true
  }
}, {
  tableName: 'stocks',
  indexes: [
    { fields: ['medicamentId'] },
    { fields: ['niveau'] },
    { fields: ['lot'] },
    { fields: ['programme'] },
    { fields: ['datePeremption'] }
  ]
});

export default Stock;
