const { User, Service } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class AuthController {
  // Connexion
  static async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: 'Nom d\'utilisateur et mot de passe requis' });
      }

      const user = await User.findOne({ where: { username }, include: [{ model: Service }] });

      if (!user) {
        return res.status(401).json({ message: 'Identifiants invalides' });
      }

      if (!user.actif) {
        return res.status(403).json({ message: 'Compte désactivé' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: 'Identifiants invalides' });
      }

      // Token d'accès (8h)
      const accessToken = jwt.sign(
        { 
          userId: user.id, 
          username: user.username, 
          role: user.role,
          serviceId: user.serviceId
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      // Token de refresh (30j)
      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '30d' }
      );

      // Sauvegarder le refresh token
      user.refreshToken = refreshToken;
      await user.save();

      res.json({
        access: accessToken,
        refresh: refreshToken,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          service: user.Service ? user.Service.nom : null,
          telephone: user.telephone,
          matricule: user.matricule
        }
      });
    } catch (error) {
      console.error('Erreur login:', error);
      res.status(500).json({ message: 'Erreur serveur lors de la connexion' });
    }
  }

  // Refresh token
  static async refreshToken(req, res) {
    try {
      const { refresh } = req.body;

      if (!refresh) {
        return res.status(400).json({ message: 'Token de refresh requis' });
      }

      const decoded = jwt.verify(refresh, process.env.JWT_REFRESH_SECRET);
      const user = await User.findByPk(decoded.userId);

      if (!user || user.refreshToken !== refresh) {
        return res.status(401).json({ message: 'Token invalide' });
      }

      const newAccessToken = jwt.sign(
        { 
          userId: user.id, 
          username: user.username, 
          role: user.role,
          serviceId: user.serviceId
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      res.json({ access: newAccessToken });
    } catch (error) {
      res.status(401).json({ message: 'Token invalide ou expiré' });
    }
  }

  // Déconnexion
  static async logout(req, res) {
    try {
      const user = await User.findByPk(req.user.userId);
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
      res.json({ message: 'Déconnecté avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la déconnexion' });
    }
  }

  // Inscription prescripteur
  static async register(req, res) {
    try {
      const { username, password, firstName, lastName, email, telephone, matricule, serviceId } = req.body;

      // Validation
      if (!username || !password || !telephone) {
        return res.status(400).json({ message: 'Champs requis manquants' });
      }

      // Vérifier si l'utilisateur existe déjà
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) {
        return res.status(409).json({ message: 'Ce nom d\'utilisateur existe déjà' });
      }

      // Hachage du mot de passe
      const hashedPassword = await bcrypt.hash(password, 10);

      // Création de l'utilisateur avec rôle prescripteur
      const user = await User.create({
        username,
        password: hashedPassword,
        firstName,
        lastName,
        email,
        telephone,
        matricule,
        serviceId,
        role: 'prescripteur',
        actif: true
      });

      // Génération code SMS (simulé)
      const smsCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // TODO: Envoyer SMS via Africa's Talking
      console.log(`Code SMS pour ${username}: ${smsCode}`);

      res.status(201).json({
        message: 'Inscription réussie. Code de vérification envoyé par SMS.',
        userId: user.id,
        username: user.username
      });
    } catch (error) {
      console.error('Erreur inscription:', error);
      res.status(500).json({ message: 'Erreur lors de l\'inscription' });
    }
  }

  // Vérification SMS
  static async verifySMS(req, res) {
    try {
      const { username, code } = req.body;

      if (!username || !code) {
        return res.status(400).json({ message: 'Username et code requis' });
      }

      const user = await User.findOne({ where: { username } });
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      // TODO: Vérifier le code SMS stocké en base/cache
      // Pour l'instant, on accepte tout code à 6 chiffres (développement)
      if (code.length !== 6 || isNaN(code)) {
        return res.status(400).json({ message: 'Code invalide' });
      }

      user.actif = true;
      await user.save();

      res.json({ message: 'Compte vérifié avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la vérification' });
    }
  }

  // Profil utilisateur connecté
  static async getProfile(req, res) {
    try {
      const user = await User.findByPk(req.user.userId, {
        include: [{ model: Service }],
        attributes: { exclude: ['password', 'refreshToken'] }
      });

      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        service: user.Service ? user.Service.nom : null,
        serviceId: user.serviceId,
        telephone: user.telephone,
        matricule: user.matricule,
        actif: user.actif,
        createdAt: user.createdAt
      });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du profil' });
    }
  }

  // Mettre à jour le profil
  static async updateProfile(req, res) {
    try {
      const { firstName, lastName, email, telephone } = req.body;
      const user = await User.findByPk(req.user.userId);

      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      if (firstName) user.firstName = firstName;
      if (lastName) user.lastName = lastName;
      if (email) user.email = email;
      if (telephone) user.telephone = telephone;

      await user.save();

      res.json({ message: 'Profil mis à jour avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la mise à jour du profil' });
    }
  }

  // Changer le mot de passe
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Mots de passe requis' });
      }

      const user = await User.findByPk(req.user.userId);
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      const validPassword = await bcrypt.compare(currentPassword, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: 'Mot de passe actuel incorrect' });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();

      res.json({ message: 'Mot de passe changé avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors du changement de mot de passe' });
    }
  }
}

module.exports = AuthController;
