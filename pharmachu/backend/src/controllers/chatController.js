const { Message, User } = require('../models');
const { Op } = require('sequelize');

class ChatController {
  static async listMessages(req, res) {
    try {
      const { destinataireId, page = 1, limit = 50 } = req.query;
      const userId = req.user.userId;
      const where = {
        [Op.or]: [
          { expediteurId: userId, destinataireId: destinataireId || { [Op.ne]: null } },
          { expediteurId: destinataireId || { [Op.ne]: null }, destinataireId: userId }
        ]
      };
      
      const messages = await Message.findAll({
        where, include: [
          { model: User, as: 'expediteur', attributes: ['id', 'username', 'firstName', 'lastName'] },
          { model: User, as: 'destinataire', attributes: ['id', 'username', 'firstName', 'lastName'] }
        ],
        order: [['createdAt', 'ASC']], limit: parseInt(limit), offset: (page - 1) * limit
      });
      res.json(messages);
    } catch (error) { res.status(500).json({ message: 'Erreur récupération messages' }); }
  }

  static async envoyerMessage(req, res) {
    try {
      const { destinataireId, contenu } = req.body;
      if (!destinataireId || !contenu) return res.status(400).json({ message: 'Champs requis manquants' });
      
      const message = await Message.create({
        expediteurId: req.user.userId, destinataireId, contenu, lu: false
      });
      res.status(201).json({ message: 'Message envoyé', message });
    } catch (error) { res.status(500).json({ message: 'Erreur envoi message' }); }
  }

  static async marquerLu(req, res) {
    try {
      const { id } = req.params;
      const message = await Message.findByPk(id);
      if (!message || message.destinataireId !== req.user.userId) {
        return res.status(404).json({ message: 'Message non trouvé' });
      }
      message.lu = true;
      await message.save();
      res.json({ message: 'Message marqué comme lu' });
    } catch (error) { res.status(500).json({ message: 'Erreur mise à jour' }); }
  }
}
module.exports = ChatController;
