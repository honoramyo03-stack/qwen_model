import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Livraison - Bons de commande fournisseurs
 * Workflow: brouillon → commandé → réceptionné
 */
const Livraison = sequelize.define('Livraison', {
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
  fournisseurId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Fournisseurs',
      key: 'id'
    }
  },
  statut: {
    type: DataTypes.ENUM('brouillon', 'commande', 'receptionne'),
    allowNull: false,
    defaultValue: 'brouillon'
  },
  dateCommande: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  dateReception: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  totalLivraison: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  remarque: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'livraisons',
  indexes: [
    { fields: ['numero'] },
    { fields: ['fournisseurId'] },
    { fields: ['statut'] }
  ]
});

export default Livraison;
