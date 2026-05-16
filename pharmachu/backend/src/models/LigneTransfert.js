import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle LigneTransfert - Lignes d'un transfert
 */
const LigneTransfert = sequelize.define('LigneTransfert', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  transfertId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Transferts',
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
  medicamentId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Medicaments',
      key: 'id'
    }
  },
  quantiteDemandee: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  quantiteTransferee: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  }
}, {
  tableName: 'lignes_transfert',
  indexes: [
    { fields: ['transfertId'] },
    { fields: ['stockId'] },
    { fields: ['medicamentId'] }
  ]
});

export default LigneTransfert;
