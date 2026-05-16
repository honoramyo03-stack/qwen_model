import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle LigneInventaire - Lignes d'un inventaire
 */
const LigneInventaire = sequelize.define('LigneInventaire', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  sessionInventaireId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'SessionsInventaire',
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
  quantiteSysteme: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  quantiteComptee: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  ecart: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  userIdCompteur: {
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
  tableName: 'lignes_inventaire',
  indexes: [
    { fields: ['sessionInventaireId'] },
    { fields: ['stockId'] },
    { fields: ['medicamentId'] }
  ]
});

export default LigneInventaire;
