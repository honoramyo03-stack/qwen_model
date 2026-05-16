import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Ordonnance
 * Workflow: en_attente → dispensee → annulee
 */
const Ordonnance = sequelize.define('Ordonnance', {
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
    allowNull: false,
    references: {
      model: 'Patients',
      key: 'id'
    }
  },
  prescripteurId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  dispensateurId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  statut: {
    type: DataTypes.ENUM('en_attente', 'dispensee', 'annulee'),
    allowNull: false,
    defaultValue: 'en_attente'
  },
  datePrescription: {
    type: DataTypes.DATE,
    allowNull: false
  },
  dateDispensation: {
    type: DataTypes.DATE,
    allowNull: true
  },
  diagnostic: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'ordonnances',
  indexes: [
    { fields: ['numero'] },
    { fields: ['patientId'] },
    { fields: ['prescripteurId'] },
    { fields: ['statut'] }
  ]
});

export default Ordonnance;
