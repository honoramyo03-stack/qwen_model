const { SessionInventaire, LigneInventaire, Stock, Medicament } = require('../models');
const { Op } = require('sequelize');

class InventaireController {
  static async listSessions(req, res) {
    try {
      const { statut, page = 1, limit = 30 } = req.query;
      const where = {};
      if (statut) where.statut = statut;
      
      const { count, rows } = await SessionInventaire.findAndCountAll({
        where, include: [{ model: Medicament, as: 'responsableDetails' }],
        order: [['createdAt', 'DESC']], limit: parseInt(limit), offset: parseInt(offset)
      });
      res.json({ total: count, page: parseInt(page), sessions: rows });
    } catch (error) { res.status(500).json({ message: 'Erreur récupération sessions' }); }
  }

  static async createSession(req, res) {
    try {
      const { medicaments, niveau, remarques } = req.body;
      if (!medicaments || medicaments.length === 0) return res.status(400).json({ message: 'Médicaments requis' });
      
      const session = await SessionInventaire.create({
        userId: req.user.userId, niveau, statut: 'en_cours', remarques
      });
      
      for (const medId of medicaments) {
        const stocks = await Stock.findAll({ where: { medicamentId: medId, niveau } });
        for (const stock of stocks) {
          await LigneInventaire.create({
            sessionInventaireId: session.id, stockId: stock.id,
            quantiteSysteme: stock.quantite, quantiteComptee: null
          });
        }
      }
      res.status(201).json({ message: 'Session inventaire créée', session });
    } catch (error) { res.status(500).json({ message: 'Erreur création session' }); }
  }

  static async getSession(req, res) {
    try {
      const { id } = req.params;
      const session = await SessionInventaire.findByPk(id, {
        include: [{ model: LigneInventaire, include: [{ model: Stock, include: [{ model: Medicament }] }] }]
      });
      if (!session) return res.status(404).json({ message: 'Session non trouvée' });
      res.json(session);
    } catch (error) { res.status(500).json({ message: 'Erreur récupération session' }); }
  }

  static async saisirComptage(req, res) {
    try {
      const { ligneId, quantiteComptee } = req.body;
      const ligne = await LigneInventaire.findByPk(ligneId, { include: [{ model: SessionInventaire }] });
      if (!ligne) return res.status(404).json({ message: 'Ligne non trouvée' });
      if (ligne.SessionInventaire.statut !== 'en_cours') return res.status(400).json({ message: 'Session clôturée' });
      
      ligne.quantiteComptee = quantiteComptee;
      ligne.ecart = (ligne.quantiteSysteme || 0) - quantiteComptee;
      await ligne.save();
      res.json({ message: 'Comptage enregistré' });
    } catch (error) { res.status(500).json({ message: 'Erreur saisie comptage' }); }
  }

  static async validerSession(req, res) {
    try {
      const { id } = req.params;
      const session = await SessionInventaire.findByPk(id, {
        include: [{ model: LigneInventaire, include: [{ model: Stock }] }]
      });
      if (!session) return res.status(404).json({ message: 'Session non trouvée' });
      
      // Ajuster les stocks
      for (const ligne of session.LigneInventaires) {
        if (ligne.quantiteComptee !== null && ligne.Stock) {
          const diff = ligne.quantiteComptee - ligne.Stock.quantite;
          if (diff !== 0) {
            ligne.Stock.quantite = ligne.quantiteComptee;
            ligne.Stock.valeurTotale = ligne.Stock.quantite * ligne.Stock.prixUnitaire;
            await ligne.Stock.save();
          }
        }
      }
      
      session.statut = 'validee';
      session.validePar = req.user.userId;
      await session.save();
      res.json({ message: 'Session validée et stocks ajustés' });
    } catch (error) { res.status(500).json({ message: 'Erreur validation session' }); }
  }
}
module.exports = InventaireController;
