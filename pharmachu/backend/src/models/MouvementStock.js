import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle MouvementStock - Historique des mouvements de stock
 */
const MouvementStock = sequelize.define('MouvementStock', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  stockId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Stocks',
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
  typeMouvement: {
    type: DataTypes.ENUM(
      'entree',
      'sortie',
      'transfert_entre',
      'transfert_sorti',
      'ajustement',
      'peremption',
      'inventaire'
    ),
    allowNull: false
  },
  quantite: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  quantiteAvant: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  quantiteApres: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  niveau: {
    type: DataTypes.ENUM('grand', 'petit', 'disp'),
    allowNull: false
  },
  lot: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  reference: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  referenceType: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true,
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
  tableName: 'mouvements_stock',
  indexes: [
    { fields: ['stockId'] },
    { fields: ['medicamentId'] },
    { fields: ['typeMouvement'] },
    { fields: ['niveau'] },
    { fields: ['createdAt'] }
  ]
});

export default MouvementStock;
