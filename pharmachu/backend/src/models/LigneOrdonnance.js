import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle LigneOrdonnance - Lignes d'une ordonnance
 */
const LigneOrdonnance = sequelize.define('LigneOrdonnance', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  ordonnanceId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Ordonnances',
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
    allowNull: true,
    references: {
      model: 'Stocks',
      key: 'id'
    }
  },
  quantitePrescrite: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  quantiteDispensee: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  posologie: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  duree: {
    type: DataTypes.STRING(50),
    allowNull: true
  }
}, {
  tableName: 'lignes_ordonnance',
  indexes: [
    { fields: ['ordonnanceId'] },
    { fields: ['medicamentId'] },
    { fields: ['stockId'] }
  ]
});

export default LigneOrdonnance;
