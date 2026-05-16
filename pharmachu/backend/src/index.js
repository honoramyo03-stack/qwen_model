import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './config/index.js';
import logger from './utils/logger.js';
import { testConnection, syncDatabase } from './config/database.js';
import models from './models/index.js';

// Import des routes
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import medicamentRoutes from './routes/medicament.routes.js';
import stockRoutes from './routes/stock.routes.js';
import livraisonRoutes from './routes/livraison.routes.js';
import transfertRoutes from './routes/transfert.routes.js';
import dispensationRoutes from './routes/dispensation.routes.js';
import inventaireRoutes from './routes/inventaire.routes.js';
import rapportRoutes from './routes/rapport.routes.js';
import chatRoutes from './routes/chat.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware de sécurité
app.use(helmet({
  contentSecurityPolicy: false, // Désactivé pour le développement
  crossOriginEmbedderPolicy: false
}));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Autoriser toutes les origines en développement
    if (config.nodeEnv === 'development' || !origin) {
      return callback(null, true);
    }
    
    const allowedOrigins = config.corsOrigins;
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS non autorisé'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    message: 'Trop de requêtes, veuillez réessayer plus tard'
  }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Logging HTTP
if (config.nodeEnv === 'development') {
  app.use(morgan('dev', { stream: logger.stream }));
} else {
  app.use(morgan('combined', { stream: logger.stream }));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'PharmaChU API is running',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/medicaments', medicamentRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/livraisons', livraisonRoutes);
app.use('/api/transferts', transfertRoutes);
app.use('/api/dispensation', dispensationRoutes);
app.use('/api/inventaire', inventaireRoutes);
app.use('/api/rapports', rapportRoutes);
app.use('/api/chat', chatRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Erreur globale:', err);
  
  res.status(err.status || 500).json({
    success: false,
    message: config.nodeEnv === 'development' 
      ? err.message 
      : 'Une erreur est survenue',
    ...(config.nodeEnv === 'development' && { stack: err.stack })
  });
});

// Démarrage du serveur
const startServer = async () => {
  try {
    // Tester la connexion à la base de données
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      logger.error('Impossible de démarrer sans base de données');
      process.exit(1);
    }
    
    // Synchroniser la base de données (créer les tables si nécessaire)
    await syncDatabase(false);
    
    // Démarrer le serveur
    app.listen(config.port, () => {
      logger.info(`
╔════════════════════════════════════════════════════════╗
║           🏥 PharmaChU API Server                      ║
║           Centre Hospitalier Universitaire             ║
║           Mahajanga                                    ║
╠════════════════════════════════════════════════════════╣
║  Serveur démarré sur le port: ${config.port}                    
║  Environnement: ${config.nodeEnv.padEnd(32)}║
║  Base de données: ${config.database.name.padEnd(28)}║
╚════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('Erreur au démarrage du serveur:', error);
    process.exit(1);
  }
};

// Gestion des signaux pour un arrêt propre
process.on('SIGTERM', () => {
  logger.info('Signal SIGTERM reçu, fermeture en cours...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('Signal SIGINT reçu, fermeture en cours...');
  process.exit(0);
});

// Démarrer le serveur
startServer();

export default app;
