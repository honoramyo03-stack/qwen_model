const { Stock, Medicament, MouvementStock, Livraison, LigneLivraison, Transfert, DemandeStock } = require('../models');
const { Op, fn, col } = require('sequelize');

class StockController {
  // Stock disponible (filtré par rôle)
  static async getDisponible(req, res) {
    try {
      const { niveau, medicamentId, programme, perimeSoon } = req.query;
      const userRole = req.user.role;

      // Déterminer le niveau visible selon le rôle
      let niveauFilter = null;
      if (userRole === 'grand_stock') niveauFilter = 'grand';
      else if (userRole === 'petit_stock') niveauFilter = 'petit';
      else if (userRole === 'dispensateur' || userRole === 'vendeur') niveauFilter = 'disp';
      else if (userRole === 'admin') niveauFilter = niveau; // Admin peut tout voir ou filtrer

      const where = { quantite: { [Op.gt]: 0 } };
      if (niveauFilter) where.niveau = niveauFilter;
      if (medicamentId) where.medicamentId = medicamentId;
      if (programme) where.programme = programme;
      if (perimeSoon === 'true') {
        const today = new Date();
        const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        where.datePeremption = { [Op.lte]: in7Days };
      }

      const stocks = await Stock.findAll({
        where,
        include: [{ model: Medicament, attributes: ['id', 'dci', 'nomMarque', 'forme', 'dosage'] }],
        order: [['datePeremption', 'ASC']]
      });

      res.json(stocks);
    } catch (error) {
      console.error('Erreur stock disponible:', error);
      res.status(500).json({ message: 'Erreur lors de la récupération du stock' });
    }
  }

  // Tableau de bord stock (KPIs)
  static async getTableauDeBord(req, res) {
    try {
      const userRole = req.user.role;
      let niveauFilter = null;
      if (userRole === 'grand_stock') niveauFilter = 'grand';
      else if (userRole === 'petit_stock') niveauFilter = 'petit';
      else if (userRole === 'dispensateur' || userRole === 'vendeur') niveauFilter = 'disp';

      const where = {};
      if (niveauFilter) where.niveau = niveauFilter;

      // Total valeurs stock
      const totalValue = await Stock.sum('valeurTotale', { where });

      // Nombre de lots
      const totalLots = await Stock.count({ where });

      // Lots périmés
      const today = new Date();
      const perimes = await Stock.count({
        where: { ...where, datePeremption: { [Op.lt]: today } }
      });

      // Péremption dans 7 jours
      const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const soonPerimes = await Stock.count({
        where: { 
          ...where, 
          datePeremption: { [Op.gte]: today, [Op.lte]: in7Days },
          quantite: { [Op.gt]: 0 }
        }
      });

      // Alertes stock bas
      const lowStock = await Stock.count({
        where: { ...where, alerteStockBas: true, quantite: { [Op.gt]: 0 } }
      });

      res.json({
        valeurTotale: totalValue || 0,
        nombreLots: totalLots,
        lotsPerimes: perimes,
        lotsBientotPerimes: soonPerimes,
        alertesStockBas: lowStock
      });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du tableau de bord' });
    }
  }

  // Notifications (filtrées par rôle)
  static async getNotifications(req, res) {
    try {
      const userRole = req.user.role;
      let niveauFilter = null;
      if (userRole === 'grand_stock') niveauFilter = 'grand';
      else if (userRole === 'petit_stock') niveauFilter = 'petit';
      else if (userRole === 'dispensateur' || userRole === 'vendeur') niveauFilter = 'disp';

      const notifications = [];
      const today = new Date();
      const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      const where = niveauFilter ? { niveau: niveauFilter } : {};

      // Lots périmés (critique)
      const perimes = await Stock.findAll({
        where: { ...where, datePeremption: { [Op.lt]: today }, quantite: { [Op.gt]: 0 } },
        include: [{ model: Medicament, attributes: ['dci', 'nomMarque'] }],
        limit: 5
      });
      if (perimes.length > 0) {
        notifications.push({
          type: 'peremption_critique',
          severity: 'critical',
          count: perimes.length,
          message: `${perimes.length} lot(s) périmé(s)`,
          items: perimes.map(p => ({ id: p.id, dci: p.Medicament?.dci, lot: p.lot }))
        });
      }

      // Stock bas (critique)
      const stockBas = await Stock.findAll({
        where: { ...where, alerteStockBas: true, quantite: { [Op.gt]: 0 } },
        include: [{ model: Medicament, attributes: ['dci', 'nomMarque'] }],
        limit: 5
      });
      if (stockBas.length > 0) {
        notifications.push({
          type: 'stock_bas',
          severity: 'critical',
          count: stockBas.length,
          message: `${stockBas.length} médicament(s) en stock bas`,
          items: stockBas.map(s => ({ id: s.id, dci: s.Medicament?.dci, quantite: s.quantite }))
        });
      }

      // Péremption dans 7 jours (attention)
      const soonPerimes7 = await Stock.count({
        where: { 
          ...where, 
          datePeremption: { [Op.gte]: today, [Op.lte]: in7Days },
          quantite: { [Op.gt]: 0 }
        }
      });
      if (soonPerimes7 > 0) {
        notifications.push({
          type: 'peremption_7j',
          severity: 'warning',
          count: soonPerimes7,
          message: `${soonPerimes7} lot(s) périme(nt) dans 7 jours`
        });
      }

      // Ordonnances en attente (dispensateur uniquement)
      if (userRole === 'dispensateur') {
        const { Ordonnance } = require('../models');
        const ordonnancesEnAttente = await Ordonnance.count({
          where: { statut: 'en_attente' }
        });
        if (ordonnancesEnAttente > 0) {
          notifications.push({
            type: 'ordonnance_en_attente',
            severity: 'warning',
            count: ordonnancesEnAttente,
            message: `${ordonnancesEnAttente} ordonnance(s) à dispenser`
          });
        }
      }

      // Transferts à valider
      if (userRole === 'grand_stock' || userRole === 'petit_stock') {
        const transfertsAValider = await Transfert.count({
          where: { 
            statut: 'en_attente',
            niveauSource: niveauFilter
          }
        });
        if (transfertsAValider > 0) {
          notifications.push({
            type: 'transfert_a_valider',
            severity: 'info',
            count: transfertsAValider,
            message: `${transfertsAValider} transfert(s) à valider`
          });
        }
      }

      res.json(notifications);
    } catch (error) {
      console.error('Erreur notifications:', error);
      res.status(500).json({ message: 'Erreur lors de la récupération des notifications' });
    }
  }

  // Liste des péremptions
  static async getPeremptions(req, res) {
    try {
      const { etat } = req.query; // 'perime', 'bientot', 'tous'
      const userRole = req.user.role;
      let niveauFilter = null;
      if (userRole === 'grand_stock') niveauFilter = 'grand';
      else if (userRole === 'petit_stock') niveauFilter = 'petit';
      else if (userRole === 'dispensateur' || userRole === 'vendeur') niveauFilter = 'disp';

      const today = new Date();
      const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      const where = {};
      if (niveauFilter) where.niveau = niveauFilter;

      if (etat === 'perime') {
        where.datePeremption = { [Op.lt]: today };
      } else if (etat === 'bientot') {
        where.datePeremption = { [Op.gte]: today, [Op.lte]: in30Days };
      }

      const stocks = await Stock.findAll({
        where: { ...where, quantite: { [Op.gt]: 0 } },
        include: [{ model: Medicament, attributes: ['id', 'dci', 'nomMarque'] }],
        order: [['datePeremption', 'ASC']]
      });

      res.json(stocks);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des péremptions' });
    }
  }

  // Médicaments programmes spéciaux
  static async getProgrammes(req, res) {
    try {
      const { programme } = req.query;
      const userRole = req.user.role;
      let niveauFilter = null;
      if (userRole === 'grand_stock') niveauFilter = 'grand';
      else if (userRole === 'petit_stock') niveauFilter = 'petit';
      else if (userRole === 'dispensateur' || userRole === 'vendeur') niveauFilter = 'disp';

      const where = { programme: { [Op.ne]: null } };
      if (programme) where.programme = programme;
      if (niveauFilter) where.niveau = niveauFilter;

      const stocks = await Stock.findAll({
        where,
        include: [{ model: Medicament, attributes: ['id', 'dci', 'nomMarque'] }],
        order: [['programme', 'ASC'], ['datePeremption', 'ASC']]
      });

      res.json(stocks);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des programmes' });
    }
  }

  // Assigner un programme à un lot
  static async setProgramme(req, res) {
    try {
      const { id } = req.params;
      const { programme } = req.body;

      const validProgrammes = ['urgence', 'covid', 'sida', 'don', 'palu', 'secours', null];
      if (!validProgrammes.includes(programme)) {
        return res.status(400).json({ message: 'Programme invalide' });
      }

      const stock = await Stock.findByPk(id);
      if (!stock) {
        return res.status(404).json({ message: 'Lot non trouvé' });
      }

      stock.programme = programme;
      await stock.save();

      res.json({ message: 'Programme assigné avec succès', stock });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de l\'assignation du programme' });
    }
  }

  // Créer un mouvement de stock
  static async createMouvement(req, res) {
    try {
      const { stockId, type, quantite, motif, reference } = req.body;

      if (!stockId || !type || !quantite) {
        return res.status(400).json({ message: 'Champs requis manquants' });
      }

      const stock = await Stock.findByPk(stockId, { include: [{ model: Medicament }] });
      if (!stock) {
        return res.status(404).json({ message: 'Lot non trouvé' });
      }

      // Vérification stock suffisant pour les sorties
      if (['sortie', 'transfert_sortie', 'perte', 'vol'].includes(type)) {
        if (quantite > stock.quantite) {
          return res.status(400).json({ message: 'Stock insuffisant' });
        }
        stock.quantite -= quantite;
      } else if (['entree', 'transfert_entree', 'ajustement_positif'].includes(type)) {
        stock.quantite += quantite;
      }

      // Recalcul valeur totale
      stock.valeurTotale = stock.quantite * stock.prixUnitaire;
      
      // Alerte stock bas
      const seuil = stock.niveau === 'grand' ? stock.Medicament.seuilAlerteGrand :
                    stock.niveau === 'petit' ? stock.Medicament.seuilAlertePetit :
                    stock.Medicament.seuilAlerteDisp;
      stock.alerteStockBas = stock.quantite <= seuil;

      await stock.save();

      // Créer le mouvement
      const mouvement = await MouvementStock.create({
        stockId,
        type,
        quantite,
        motif,
        reference,
        userId: req.user.userId
      });

      res.status(201).json({ message: 'Mouvement enregistré avec succès', mouvement });
    } catch (error) {
      console.error('Erreur mouvement stock:', error);
      res.status(500).json({ message: 'Erreur lors de l\'enregistrement du mouvement' });
    }
  }
}

module.exports = StockController;
