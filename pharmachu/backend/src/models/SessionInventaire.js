import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle SessionInventaire - Sessions de comptage
 */
const SessionInventaire = sequelize.define('SessionInventaire', {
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
  niveau: {
    type: DataTypes.ENUM('grand', 'petit', 'disp'),
    allowNull: false
  },
  userIdCreateur: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  statut: {
    type: DataTypes.ENUM('en_cours', 'terminee', 'validee'),
    allowNull: false,
    defaultValue: 'en_cours'
  },
  dateDebut: {
    type: DataTypes.DATE,
    allowNull: false
  },
  dateFin: {
    type: DataTypes.DATE,
    allowNull: true
  },
  dateValidation: {
    type: DataTypes.DATE,
    allowNull: true
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'sessions_inventaire',
  indexes: [
    { fields: ['numero'] },
    { fields: ['niveau'] },
    { fields: ['statut'] }
  ]
});

export default SessionInventaire;
