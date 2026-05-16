import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle LigneVente - Lignes d'une vente
 */
const LigneVente = sequelize.define('LigneVente', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  venteId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Ventes',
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
  stockId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Stocks',
      key: 'id'
    }
  },
  quantite: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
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
  tableName: 'lignes_vente',
  indexes: [
    { fields: ['venteId'] },
    { fields: ['medicamentId'] },
    { fields: ['stockId'] }
  ]
});

export default LigneVente;
