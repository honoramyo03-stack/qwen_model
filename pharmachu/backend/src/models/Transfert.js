import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Transfert - Transferts inter-niveaux
 * Workflow: en_attente → valide/rejete
 */
const Transfert = sequelize.define('Transfert', {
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
  niveauSource: {
    type: DataTypes.ENUM('grand', 'petit', 'disp'),
    allowNull: false
  },
  niveauDestinataire: {
    type: DataTypes.ENUM('grand', 'petit', 'disp'),
    allowNull: false
  },
  userIdDemandeur: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  userIdValidateur: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  statut: {
    type: DataTypes.ENUM('en_attente', 'valide', 'rejete'),
    allowNull: false,
    defaultValue: 'en_attente'
  },
  dateDemande: {
    type: DataTypes.DATE,
    allowNull: false
  },
  dateValidation: {
    type: DataTypes.DATE,
    allowNull: true
  },
  motifRejet: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'transferts',
  indexes: [
    { fields: ['numero'] },
    { fields: ['niveauSource'] },
    { fields: ['niveauDestinataire'] },
    { fields: ['statut'] }
  ]
});

export default Transfert;
