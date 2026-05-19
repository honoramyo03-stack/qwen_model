const { Transfert, DemandeStock, Stock, Medicament, MouvementStock } = require('../models');
const { Op } = require('sequelize');

class TransfertController {
  // Liste des transferts
  static async list(req, res) {
    try {
      const { statut, niveau, page = 1, limit = 30 } = req.query;
      const userRole = req.user.role;

      const where = {};
      if (statut) where.statut = statut;

      // Filtrer selon le rôle
      if (userRole === 'grand_stock') {
        where.niveauSource = 'grand';
      } else if (userRole === 'petit_stock') {
        if (niveau === 'source') where.niveauSource = 'petit';
        else if (niveau === 'dest') where.niveauDest = 'petit';
      } else if (userRole === 'dispensateur') {
        where.niveauDest = 'disp';
      }

      const { count, rows } = await Transfert.findAndCountAll({
        where,
        include: [
          { model: Stock, include: [{ model: Medicament }] },
          { model: Medicament, as: 'medicamentDetails' }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({ total: count, page: parseInt(page), totalPages: Math.ceil(count / limit), transferts: rows });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des transferts' });
    }
  }

  // Créer une demande de transfert
  static async create(req, res) {
    try {
      const { stockId, quantite, motif } = req.body;

      if (!stockId || !quantite || quantite <= 0) {
        return res.status(400).json({ message: 'Champs requis invalides' });
      }

      const stock = await Stock.findByPk(stockId, { include: [{ model: Medicament }] });
      if (!stock) {
        return res.status(404).json({ message: 'Lot non trouvé' });
      }

      // Déterminer niveaux source et destination
      let niveauSource, niveauDest;
      if (req.user.role === 'petit_stock') {
        niveauSource = 'grand'; niveauDest = 'petit';
      } else if (req.user.role === 'dispensateur' || req.user.role === 'vendeur') {
        niveauSource = 'petit'; niveauDest = 'disp';
      } else {
        return res.status(403).json({ message: 'Rôle non autorisé à créer un transfert' });
      }

      const transfert = await Transfert.create({
        stockId,
        niveauSource,
        niveauDest,
        quantite,
        motif,
        statut: 'en_attente',
        userId: req.user.userId
      });

      res.status(201).json({ message: 'Demande de transfert créée avec succès', transfert });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la création du transfert' });
    }
  }

  // Valider un transfert
  static async valider(req, res) {
    try {
      const { id } = req.params;
      const transfert = await Transfert.findByPk(id, {
        include: [{ model: Stock, include: [{ model: Medicament }] }]
      });

      if (!transfert) {
        return res.status(404).json({ message: 'Transfert non trouvé' });
      }

      if (transfert.statut !== 'en_attente') {
        return res.status(400).json({ message: 'Transfert déjà traité' });
      }

      // Vérifier que l'utilisateur est du niveau source
      const userRole = req.user.role;
      if ((userRole === 'grand_stock' && transfert.niveauSource !== 'grand') ||
          (userRole === 'petit_stock' && transfert.niveauSource !== 'petit')) {
        return res.status(403).json({ message: 'Non autorisé à valider ce transfert' });
      }

      // Vérifier stock suffisant
      if (transfert.Stock.quantite < transfert.quantite) {
        return res.status(400).json({ message: 'Stock insuffisant' });
      }

      // Décrémenter stock source
      transfert.Stock.quantite -= transfert.quantite;
      transfert.Stock.valeurTotale = transfert.Stock.quantite * transfert.Stock.prixUnitaire;
      await transfert.Stock.save();

      // Créer mouvement sortie
      await MouvementStock.create({
        stockId: transfert.Stock.id,
        type: 'transfert_sortie',
        quantite: transfert.quantite,
        motif: `Transfert vers ${transfert.niveauDest}`,
        reference: `TRF-${transfert.id}`,
        userId: req.user.userId
      });

      // Créer lot destination
      const nouveauStock = await Stock.create({
        medicamentId: transfert.Stock.medicamentId,
        niveau: transfert.niveauDest,
        lot: transfert.Stock.lot,
        quantite: transfert.quantite,
        prixUnitaire: transfert.Stock.prixUnitaire,
        valeurTotale: transfert.quantite * transfert.Stock.prixUnitaire,
        datePeremption: transfert.Stock.datePeremption,
        programme: transfert.Stock.programme
      });

      // Créer mouvement entrée
      await MouvementStock.create({
        stockId: nouveauStock.id,
        type: 'transfert_entree',
        quantite: transfert.quantite,
        motif: `Transfert depuis ${transfert.niveauSource}`,
        reference: `TRF-${transfert.id}`,
        userId: req.user.userId
      });

      transfert.statut = 'valide';
      transfert.validePar = req.user.userId;
      transfert.dateValidation = new Date();
      await transfert.save();

      res.json({ message: 'Transfert validé avec succès' });
    } catch (error) {
      console.error('Erreur validation transfert:', error);
      res.status(500).json({ message: 'Erreur lors de la validation du transfert' });
    }
  }

  // Rejeter un transfert
  static async rejeter(req, res) {
    try {
      const { id } = req.params;
      const { motifRejet } = req.body;

      const transfert = await Transfert.findByPk(id);
      if (!transfert) {
        return res.status(404).json({ message: 'Transfert non trouvé' });
      }

      if (transfert.statut !== 'en_attente') {
        return res.status(400).json({ message: 'Transfert déjà traité' });
      }

      transfert.statut = 'rejete';
      transfert.motifRejet = motifRejet;
      transfert.rejetePar = req.user.userId;
      await transfert.save();

      res.json({ message: 'Transfert rejeté' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors du rejet du transfert' });
    }
  }

  // Liste des demandes de stock
  static async getDemandes(req, res) {
    try {
      const { statut, page = 1, limit = 30 } = req.query;
      const offset = (page - 1) * limit;

      const where = {};
      if (statut) where.statut = statut;

      const { count, rows } = await DemandeStock.findAndCountAll({
        where,
        include: [{ model: Medicament }],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({ total: count, page: parseInt(page), totalPages: Math.ceil(count / limit), demandes: rows });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des demandes' });
    }
  }

  // Créer une demande de stock
  static async createDemande(req, res) {
    try {
      const { medicamentId, quantiteSouhaitee, motif, niveauCible } = req.body;

      if (!medicamentId || !quantiteSouhaitee) {
        return res.status(400).json({ message: 'Champs requis manquants' });
      }

      const demande = await DemandeStock.create({
        medicamentId,
        quantiteSouhaitee,
        motif,
        niveauCible: niveauCible || 'petit',
        statut: 'en_attente',
        userId: req.user.userId
      });

      res.status(201).json({ message: 'Demande créée avec succès', demande });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la création de la demande' });
    }
  }
}

module.exports = TransfertController;
