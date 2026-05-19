const { User, Service, AuditLog } = require('../models');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');

class UserController {
  // Liste des utilisateurs (Admin uniquement)
  static async list(req, res) {
    try {
      const { role, service, actif, search } = req.query;
      
      const where = {};
      if (role) where.role = role;
      if (actif !== undefined) where.actif = actif === 'true';
      if (search) {
        where[Op.or] = [
          { username: { [Op.iLike]: `%${search}%` } },
          { firstName: { [Op.iLike]: `%${search}%` } },
          { lastName: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } }
        ];
      }

      const users = await User.findAll({
        where,
        include: [{ model: Service, attributes: ['id', 'nom', 'code'] }],
        attributes: { exclude: ['password', 'refreshToken'] },
        order: [['createdAt', 'DESC']]
      });

      res.json(users);
    } catch (error) {
      console.error('Erreur liste utilisateurs:', error);
      res.status(500).json({ message: 'Erreur lors de la récupération des utilisateurs' });
    }
  }

  // Créer un utilisateur (Admin uniquement)
  static async create(req, res) {
    try {
      const { username, password, firstName, lastName, email, telephone, matricule, role, serviceId, actif } = req.body;

      // Validation
      if (!username || !password || !role) {
        return res.status(400).json({ message: 'Champs requis manquants' });
      }

      // Rôles valides
      const validRoles = ['admin', 'grand_stock', 'petit_stock', 'dispensateur', 'vendeur', 'prescripteur'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ message: 'Rôle invalide' });
      }

      // Vérifier si l'utilisateur existe déjà
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) {
        return res.status(409).json({ message: 'Ce nom d\'utilisateur existe déjà' });
      }

      // Hachage du mot de passe
      const hashedPassword = await bcrypt.hash(password, 10);

      // Création de l'utilisateur
      const user = await User.create({
        username,
        password: hashedPassword,
        firstName,
        lastName,
        email,
        telephone,
        matricule,
        role,
        serviceId,
        actif: actif !== undefined ? actif : true
      });

      // Log audit
      await AuditLog.create({
        userId: req.user.userId,
        action: 'CREATE_USER',
        table: 'users',
        recordId: user.id,
        details: `Création utilisateur ${username} (${role})`,
        ipAddress: req.ip
      });

      res.status(201).json({
        message: 'Utilisateur créé avec succès',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          serviceId: user.serviceId,
          actif: user.actif
        }
      });
    } catch (error) {
      console.error('Erreur création utilisateur:', error);
      res.status(500).json({ message: 'Erreur lors de la création de l\'utilisateur' });
    }
  }

  // Détails d'un utilisateur
  static async getOne(req, res) {
    try {
      const { id } = req.params;
      
      const user = await User.findByPk(id, {
        include: [{ model: Service }],
        attributes: { exclude: ['password', 'refreshToken'] }
      });

      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération de l\'utilisateur' });
    }
  }

  // Mettre à jour un utilisateur
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { firstName, lastName, email, telephone, matricule, role, serviceId, actif } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      // Mise à jour des champs
      if (firstName !== undefined) user.firstName = firstName;
      if (lastName !== undefined) user.lastName = lastName;
      if (email !== undefined) user.email = email;
      if (telephone !== undefined) user.telephone = telephone;
      if (matricule !== undefined) user.matricule = matricule;
      if (role !== undefined) {
        const validRoles = ['admin', 'grand_stock', 'petit_stock', 'dispensateur', 'vendeur', 'prescripteur'];
        if (!validRoles.includes(role)) {
          return res.status(400).json({ message: 'Rôle invalide' });
        }
        user.role = role;
      }
      if (serviceId !== undefined) user.serviceId = serviceId;
      if (actif !== undefined) user.actif = actif;

      await user.save();

      // Log audit
      await AuditLog.create({
        userId: req.user.userId,
        action: 'UPDATE_USER',
        table: 'users',
        recordId: user.id,
        details: `Modification utilisateur ${user.username}`,
        ipAddress: req.ip
      });

      res.json({ message: 'Utilisateur mis à jour avec succès' });
    } catch (error) {
      console.error('Erreur mise à jour utilisateur:', error);
      res.status(500).json({ message: 'Erreur lors de la mise à jour de l\'utilisateur' });
    }
  }

  // Réinitialiser le mot de passe d'un utilisateur
  static async resetPassword(req, res) {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
      }

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      user.refreshToken = null; // Invalider les sessions en cours
      await user.save();

      // Log audit
      await AuditLog.create({
        userId: req.user.userId,
        action: 'RESET_PASSWORD',
        table: 'users',
        recordId: user.id,
        details: `Réinitialisation mot de passe pour ${user.username}`,
        ipAddress: req.ip
      });

      res.json({ message: 'Mot de passe réinitialisé avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe' });
    }
  }

  // Supprimer un utilisateur (soft delete via actif=false)
  static async delete(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      // Empêcher la suppression de son propre compte
      if (user.id === req.user.userId) {
        return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte' });
      }

      user.actif = false;
      user.refreshToken = null;
      await user.save();

      // Log audit
      await AuditLog.create({
        userId: req.user.userId,
        action: 'DELETE_USER',
        table: 'users',
        recordId: user.id,
        details: `Désactivation utilisateur ${user.username}`,
        ipAddress: req.ip
      });

      res.json({ message: 'Utilisateur désactivé avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la désactivation de l\'utilisateur' });
    }
  }

  // Réinitialisation complète des comptes (Admin uniquement)
  static async resetAllAccounts(req, res) {
    try {
      const { confirmation, nouveauUsername, nouveauPassword } = req.body;

      if (confirmation !== 'CONFIRMER') {
        return res.status(400).json({ message: 'Confirmation requise' });
      }

      // Supprimer tous les utilisateurs et tokens
      await User.destroy({ truncate: true, cascade: true });

      // Recréer un unique compte admin
      const hashedPassword = await bcrypt.hash(nouveauPassword || 'Admin@2024!', 10);
      const admin = await User.create({
        username: nouveauUsername || 'admin',
        password: hashedPassword,
        firstName: 'Administrateur',
        lastName: 'Principal',
        role: 'admin',
        actif: true
      });

      // Log audit
      await AuditLog.create({
        userId: req.user.userId,
        action: 'RESET_ALL_ACCOUNTS',
        table: 'users',
        details: `Réinitialisation complète des comptes. Nouvel admin: ${admin.username}`,
        ipAddress: req.ip
      });

      res.json({ 
        message: 'Tous les comptes ont été réinitialisés. Nouveau compte admin créé.',
        username: admin.username
      });
    } catch (error) {
      console.error('Erreur réinitialisation comptes:', error);
      res.status(500).json({ message: 'Erreur lors de la réinitialisation des comptes' });
    }
  }

  // Journal d'audit (Admin uniquement)
  static async getAuditLog(req, res) {
    try {
      const { page = 1, limit = 50, action, table, userId } = req.query;
      const offset = (page - 1) * limit;

      const where = {};
      if (action) where.action = action;
      if (table) where.table = table;
      if (userId) where.userId = userId;

      const { count, rows } = await AuditLog.findAndCountAll({
        where,
        include: [{ model: User, attributes: ['id', 'username', 'role'] }],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        logs: rows
      });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du journal d\'audit' });
    }
  }

  // Liste des services
  static async getServices(req, res) {
    try {
      const services = await Service.findAll({
        order: [['nom', 'ASC']]
      });
      res.json(services);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des services' });
    }
  }
}

module.exports = UserController;
