import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle DemandeStock - Demandes de réapprovisionnement
 */
const DemandeStock = sequelize.define('DemandeStock', {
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
  statut: {
    type: DataTypes.ENUM('en_attente', 'valide', 'rejete'),
    allowNull: false,
    defaultValue: 'en_attente'
  },
  dateDemande: {
    type: DataTypes.DATE,
    allowNull: false
  },
  motif: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'demandes_stock',
  indexes: [
    { fields: ['numero'] },
    { fields: ['niveauDestinataire'] },
    { fields: ['statut'] }
  ]
});

export default DemandeStock;
