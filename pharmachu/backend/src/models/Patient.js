import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Patient
 */
const Patient = sequelize.define('Patient', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  nom: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  prenom: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  dateNaissance: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  sexe: {
    type: DataTypes.ENUM('M', 'F'),
    allowNull: true
  },
  telephone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  adresse: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  numeroDossier: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true
  }
}, {
  tableName: 'patients',
  indexes: [
    { fields: ['numeroDossier'] }
  ]
});

export default Patient;
