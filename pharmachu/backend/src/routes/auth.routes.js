import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { authenticate } from '../middleware/auth.js';
import { logAudit } from '../middleware/audit.js';
import User from '../models/User.js';
import Service from '../models/Service.js';

const router = express.Router();

/**
 * POST /api/auth/login
 * Connexion utilisateur avec JWT
 */
router.post('/login', [
  body('username').trim().notEmpty().withMessage('Nom d\'utilisateur requis'),
  body('password').notEmpty().withMessage('Mot de passe requis')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation échouée',
        errors: errors.array()
      });
    }

    const { username, password } = req.body;

    // Trouver l'utilisateur
    const user = await User.findOne({
      where: { username },
      include: [{ model: Service, as: 'service', attributes: ['code', 'nom'] }]
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    // Vérifier si le compte est actif
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Compte désactivé. Contactez l\'administrateur.'
      });
    }

    // Vérifier le mot de passe
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    // Générer les tokens JWT
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    });

    const refreshToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn
    });

    // Mettre à jour le dernier login et le refresh token
    user.lastLogin = new Date();
    user.refreshToken = refreshToken;
    await user.save();

    // Journaliser la connexion
    await logAudit({
      userId: user.id,
      action: 'login',
      entity: 'User',
      entityId: user.id,
      description: `Connexion de ${username}`,
      ip: req.ip || req.connection.remoteAddress
    });

    logger.info(`Connexion réussie: ${username} (${user.role})`);

    res.json({
      success: true,
      message: 'Connexion réussie',
      data: {
        access: accessToken,
        refresh: refreshToken,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          matricule: user.matricule,
          telephone: user.telephone,
          service: user.service,
          lastLogin: user.lastLogin
        }
      }
    });
  } catch (error) {
    logger.error('Erreur lors de la connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la connexion'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Rafraîchir le token d'accès
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refresh } = req.body;

    if (!refresh) {
      return res.status(400).json({
        success: false,
        message: 'Token de rafraîchissement requis'
      });
    }

    // Vérifier le refresh token
    const decoded = jwt.verify(refresh, config.jwt.secret);

    // Vérifier que l'utilisateur existe toujours
    const user = await User.findByPk(decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur invalide ou désactivé'
      });
    }

    // Générer un nouveau token d'accès
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    });

    res.json({
      success: true,
      data: {
        access: accessToken
      }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token de rafraîchissement expiré. Veuillez vous reconnecter.'
      });
    }

    logger.error('Erreur lors du rafraîchissement du token:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

/**
 * POST /api/auth/logout
 * Déconnexion utilisateur
 */
router.post('/logout', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);

    if (user) {
      user.refreshToken = null;
      await user.save();

      await logAudit({
        userId: user.id,
        action: 'logout',
        entity: 'User',
        entityId: user.id,
        description: `Déconnexion de ${user.username}`
      });
    }

    res.json({
      success: true,
      message: 'Déconnexion réussie'
    });
  } catch (error) {
    logger.error('Erreur lors de la déconnexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

/**
 * POST /api/auth/inscription
 * Inscription d'un prescripteur avec vérification SMS (optionnel)
 */
router.post('/inscription', [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('Le nom d\'utilisateur doit contenir entre 3 et 50 caractères'),
  body('password').isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères'),
  body('telephone').optional().trim(),
  body('firstName').optional().trim(),
  body('lastName').optional().trim(),
  body('matricule').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation échouée',
        errors: errors.array()
      });
    }

    const { username, password, telephone, firstName, lastName, matricule } = req.body;

    // Vérifier si le nom d'utilisateur existe déjà
    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Ce nom d\'utilisateur est déjà pris'
      });
    }

    // Hacher le mot de passe
    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    // Créer l'utilisateur avec le rôle prescripteur
    const user = await User.create({
      username,
      password: hashedPassword,
      telephone,
      firstName,
      lastName,
      matricule,
      role: 'prescripteur'
    });

    logger.info(`Nouveau prescripteur inscrit: ${username}`);

    res.status(201).json({
      success: true,
      message: 'Inscription réussie. Votre compte sera activé par un administrateur.',
      data: {
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      }
    });
  } catch (error) {
    logger.error('Erreur lors de l\'inscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'inscription'
    });
  }
});

/**
 * GET /api/auth/me
 * Récupérer le profil de l'utilisateur connecté
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Service, as: 'service', attributes: ['code', 'nom'] }],
      attributes: { exclude: ['password', 'refreshToken'] }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        matricule: user.matricule,
        telephone: user.telephone,
        service: user.service,
        isActive: user.isActive,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

export default router;
