const { Patient, Ordonnance, LigneOrdonnance, Vente, LigneVente, Distribution, Stock, Medicament } = require('../models');
const { Op } = require('sequelize');

class DispensationController {
  // ========== PATIENTS ==========
  static async listPatients(req, res) {
    try {
      const { search, page = 1, limit = 30 } = req.query;
      const offset = (page - 1) * limit;
      const where = {};
      if (search) {
        where[Op.or] = [
          { nom: { [Op.iLike]: `%${search}%` } },
          { prenom: { [Op.iLike]: `%${search}%` } },
          { numeroDossier: { [Op.iLike]: `%${search}%` } }
        ];
      }
      const { count, rows } = await Patient.findAndCountAll({
        where, order: [['createdAt', 'DESC']], limit: parseInt(limit), offset: parseInt(offset)
      });
      res.json({ total: count, page: parseInt(page), patients: rows });
    } catch (error) { res.status(500).json({ message: 'Erreur récupération patients' }); }
  }

  static async createPatient(req, res) {
    try {
      const { nom, prenom, dateNaissance, sexe, telephone, adresse, numeroDossier } = req.body;
      if (!nom || !prenom) return res.status(400).json({ message: 'Nom et prénom requis' });
      const patient = await Patient.create({ nom, prenom, dateNaissance, sexe, telephone, adresse, numeroDossier });
      res.status(201).json({ message: 'Patient créé avec succès', patient });
    } catch (error) { res.status(500).json({ message: 'Erreur création patient' }); }
  }

  // ========== ORDONNANCES ==========
  static async listOrdonnances(req, res) {
    try {
      const { statut, page = 1, limit = 30 } = req.query;
      const userRole = req.user.role;
      const where = {};
      if (statut) where.statut = statut;
      if (userRole === 'prescripteur') where.userId = req.user.userId;
      
      const { count, rows } = await Ordonnance.findAndCountAll({
        where,
        include: [
          { model: Patient },
          { model: LigneOrdonnance, include: [{ model: Medicament }] },
          { model: Medicament, as: 'prescripteurDetails', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit), offset: parseInt(offset)
      });
      res.json({ total: count, page: parseInt(page), ordonnances: rows });
    } catch (error) { res.status(500).json({ message: 'Erreur récupération ordonnances' }); }
  }

  static async createOrdonnance(req, res) {
    try {
      const { patientId, lignes, remarques } = req.body;
      if (!patientId || !lignes || lignes.length === 0) return res.status(400).json({ message: 'Champs requis manquants' });
      
      const ordonnance = await Ordonnance.create({
        patientId, userId: req.user.userId, statut: 'en_attente', remarques
      });
      
      for (const ligne of lignes) {
        await LigneOrdonnance.create({
          ordonnanceId: ordonnance.id, medicamentId: ligne.medicamentId,
          quantitePrescrite: ligne.quantite, posologie: ligne.posologie
        });
      }
      res.status(201).json({ message: 'Ordonnance créée avec succès', ordonnance });
    } catch (error) { res.status(500).json({ message: 'Erreur création ordonnance' }); }
  }

  static async dispenserLigne(req, res) {
    try {
      const { id } = req.params;
      const { ligneId, quantiteDispensee } = req.body;
      
      const ordonnance = await Ordonnance.findByPk(id, { include: [{ model: LigneOrdonnance, include: [{ model: Medicament }] }] });
      if (!ordonnance) return res.status(404).json({ message: 'Ordonnance non trouvée' });
      
      const ligne = ordonnance.LigneOrdonnances.find(l => l.id === ligneId);
      if (!ligne) return res.status(404).json({ message: 'Ligne non trouvée' });
      
      // Vérifier stock dispensateur
      const stock = await Stock.findOne({
        where: { medicamentId: ligne.medicamentId, niveau: 'disp', quantite: { [Op.gte]: quantiteDispensee } }
      });
      if (!stock) return res.status(400).json({ message: 'Stock insuffisant au niveau dispensateur' });
      
      // Décrémenter stock
      stock.quantite -= quantiteDispensee;
      stock.valeurTotale = stock.quantite * stock.prixUnitaire;
      await stock.save();
      
      ligne.quantiteDispensee = quantiteDispensee;
      ligne.stockId = stock.id;
      await ligne.save();
      
      // Si toutes les lignes sont dispensées, marquer ordonnance comme dispensée
      const toutesDispensees = ordonnance.LigneOrdonnances.every(l => l.quantiteDispensee >= l.quantitePrescrite);
      if (toutesDispensees) ordonnance.statut = 'dispensee';
      await ordonnance.save();
      
      res.json({ message: 'Ligne dispensée avec succès' });
    } catch (error) { res.status(500).json({ message: 'Erreur dispensation' }); }
  }

  // ========== VENTES DIRECTES ==========
  static async listVentes(req, res) {
    try {
      const { encaisse, priseEnCharge, page = 1, limit = 30 } = req.query;
      const where = {};
      if (encaisse !== undefined) where.encaisse = encaisse === 'true';
      if (priseEnCharge) where.priseEnCharge = priseEnCharge;
      
      const { count, rows } = await Vente.findAndCountAll({
        where,
        include: [
          { model: Patient },
          { model: LigneVente, include: [{ model: Medicament }] },
          { model: Medicament, as: 'vendeurDetails', attributes: ['id', 'firstName', 'lastName'] }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit), offset: parseInt(offset)
      });
      
      // Calculer totaux
      const totalEncaisse = rows.filter(v => v.encaisse).reduce((sum, v) => sum + v.montantTotal, 0);
      const totalNonEncaisse = rows.filter(v => !v.encaisse).reduce((sum, v) => sum + v.montantTotal, 0);
      
      res.json({ total: count, page: parseInt(page), ventes: rows, resume: { totalEncaisse, totalNonEncaisse } });
    } catch (error) { res.status(500).json({ message: 'Erreur récupération ventes' }); }
  }

  static async createVente(req, res) {
    try {
      const { patientId, lignes, priseEnCharge = 'aucune', montantPriseEnCharge = 0 } = req.body;
      if (!lignes || lignes.length === 0) return res.status(400).json({ message: 'Lignes requises' });
      
      // Calculer total
      let montantTotal = 0;
      for (const ligne of lignes) {
        montantTotal += ligne.quantite * ligne.prixUnitaire;
      }
      
      const encaisse = priseEnCharge === 'aucune';
      
      const vente = await Vente.create({
        patientId, userId: req.user.userId, montantTotal, priseEnCharge,
        montantPriseEnCharge: encaisse ? 0 : montantPriseEnCharge, encaisse
      });
      
      for (const ligne of lignes) {
        await LigneVente.create({
          venteId: vente.id, medicamentId: ligne.medicamentId,
          quantite: ligne.quantite, prixUnitaire: ligne.prixUnitaire
        });
        
        // Décrémenter stock dispensateur
        const stock = await Stock.findOne({
          where: { medicamentId: ligne.medicamentId, niveau: 'disp' }
        });
        if (stock && stock.quantite >= ligne.quantite) {
          stock.quantite -= ligne.quantite;
          stock.valeurTotale = stock.quantite * stock.prixUnitaire;
          await stock.save();
        } else {
          return res.status(400).json({ message: `Stock insuffisant pour ${ligne.medicamentId}` });
        }
      }
      
      res.status(201).json({ message: 'Vente créée avec succès', vente });
    } catch (error) { res.status(500).json({ message: 'Erreur création vente' }); }
  }

  // ========== DISTRIBUTIONS PROGRAMMES ==========
  static async listDistributions(req, res) {
    try {
      const { programme, page = 1, limit = 30 } = req.query;
      const where = {};
      if (programme) where.programme = programme;
      
      const { count, rows } = await Distribution.findAndCountAll({
        where,
        include: [{ model: Patient }, { model: Stock, include: [{ model: Medicament }] }],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit), offset: parseInt(offset)
      });
      res.json({ total: count, page: parseInt(page), distributions: rows });
    } catch (error) { res.status(500).json({ message: 'Erreur récupération distributions' }); }
  }

  static async createDistribution(req, res) {
    try {
      const { stockId, patientId, quantite, remarque } = req.body;
      if (!stockId || !quantite) return res.status(400).json({ message: 'Champs requis manquants' });
      
      const stock = await Stock.findByPk(stockId, { include: [{ model: Medicament }] });
      if (!stock || stock.quantite < quantite) return res.status(400).json({ message: 'Stock insuffisant' });
      if (!stock.programme) return res.status(400).json({ message: 'Ce lot n\'est pas affecté à un programme' });
      
      stock.quantite -= quantite;
      stock.valeurTotale = stock.quantite * stock.prixUnitaire;
      await stock.save();
      
      const distribution = await Distribution.create({
        stockId, patientId, quantite, programme: stock.programme, remarque, userId: req.user.userId
      });
      
      res.status(201).json({ message: 'Distribution créée avec succès', distribution });
    } catch (error) { res.status(500).json({ message: 'Erreur création distribution' }); }
  }
}

module.exports = DispensationController;
