import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

/**
 * Modèle Médicament - Catalogue des médicaments
 * 165+ DCI, 22 catégories, conditionnement (plaquette/boîte)
 */
const Medicament = sequelize.define('Medicament', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  codeInterne: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true
  },
  dci: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  nomMarque: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  codeBarres: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true
  },
  formeGalenique: {
    type: DataTypes.ENUM(
      'comprime',
      'gelule',
      'sirop',
      'injection',
      'pommade',
      'creme',
      'gouttes',
      'sachet',
      'suppositoire',
      'autre'
    ),
    allowNull: false,
    defaultValue: 'comprime'
  },
  dosage: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  conditionnement: {
    type: DataTypes.ENUM('plaquette', 'boite'),
    allowNull: false,
    defaultValue: 'boite'
  },
  voieAdministration: {
    type: DataTypes.ENUM('orale', 'iv', 'im', 'topique', 'rectale'),
    allowNull: false,
    defaultValue: 'orale'
  },
  prixUnitaire: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      min: 0
    }
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Categories',
      key: 'id'
    }
  },
  prescriptionObligatoire: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  seuilAlerteGrand: {
    type: DataTypes.INTEGER,
    defaultValue: 100
  },
  seuilAlertePetit: {
    type: DataTypes.INTEGER,
    defaultValue: 50
  },
  seuilAlerteDisp: {
    type: DataTypes.INTEGER,
    defaultValue: 20
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'medicaments',
  indexes: [
    { fields: ['codeInterne'] },
    { fields: ['dci'] },
    { fields: ['codeBarres'] },
    { fields: ['categoryId'] }
  ]
});

export default Medicament;
