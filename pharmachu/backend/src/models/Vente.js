import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Vente - Ventes directes sans ordonnance
 * Prise en charge: aucune, umg, btsda
 * Statut: encaisse (true/false)
 */
const Vente = sequelize.define('Vente', {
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
  priseEnCharge: {
    type: DataTypes.ENUM('aucune', 'umg', 'btsda'),
    allowNull: false,
    defaultValue: 'aucune'
  },
  montantPriseEnCharge: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00,
    validate: {
      min: 0
    }
  },
  totalVente: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  montantAPayer: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  encaisse: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  dateVente: {
    type: DataTypes.DATE,
    allowNull: false
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'ventes',
  indexes: [
    { fields: ['numero'] },
    { fields: ['patientId'] },
    { fields: ['userId'] },
    { fields: ['priseEnCharge'] },
    { fields: ['encaisse'] },
    { fields: ['dateVente'] }
  ]
});

export default Vente;
