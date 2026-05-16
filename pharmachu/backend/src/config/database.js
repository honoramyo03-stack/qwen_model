import { Sequelize } from 'sequelize';
import config from './index.js';
import logger from '../utils/logger.js';

const { database } = config;

// Configuration de Sequelize
const sequelize = new Sequelize({
  dialect: database.dialect,
  host: database.host,
  port: database.port,
  database: database.name,
  username: database.user,
  password: database.password,
  pool: database.pool,
  logging: config.nodeEnv === 'development' ? (msg) => logger.debug(msg) : false,
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true
  }
});

// Test de connexion
export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Connexion à la base de données établie avec succès');
    return true;
  } catch (error) {
    logger.error('❌ Impossible de se connecter à la base de données:', error.message);
    return false;
  }
};

// Synchronisation des modèles
export const syncDatabase = async (force = false) => {
  try {
    await sequelize.sync({ force });
    logger.info('✅ Base de données synchronisée');
    return true;
  } catch (error) {
    logger.error('❌ Erreur lors de la synchronisation:', error.message);
    return false;
  }
};

export default sequelize;
