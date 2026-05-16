import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle LigneLivraison - Lignes d'une livraison
 * Sous-total automatique par ligne (quantité × prix)
 */
const LigneLivraison = sequelize.define('LigneLivraison', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  livraisonId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Livraisons',
      key: 'id'
    }
  },
  medicamentId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Medicaments',
      key: 'id'
    }
  },
  quantiteCommandee: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  quantiteRecue: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  lot: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  datePeremption: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  prixUnitaire: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  sousTotal: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00
  }
}, {
  tableName: 'lignes_livraison',
  indexes: [
    { fields: ['livraisonId'] },
    { fields: ['medicamentId'] }
  ]
});

export default LigneLivraison;
