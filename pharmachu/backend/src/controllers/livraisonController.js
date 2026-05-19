const { Livraison, LigneLivraison, Stock, Medicament, MouvementStock } = require('../models');
const { Op } = require('sequelize');

class LivraisonController {
  // Liste des livraisons
  static async list(req, res) {
    try {
      const { statut, fournisseur, page = 1, limit = 30 } = req.query;
      const offset = (page - 1) * limit;

      const where = {};
      if (statut) where.statut = statut;

      const { count, rows } = await Livraison.findAndCountAll({
        where,
        include: [
          { model: LigneLivraison, include: [{ model: Medicament }] },
          { model: Medicament, as: 'fournisseurDetails', attributes: ['nom'] }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({ total: count, page: parseInt(page), totalPages: Math.ceil(count / limit), livraisons: rows });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des livraisons' });
    }
  }

  // Créer une livraison (brouillon)
  static async create(req, res) {
    try {
      const { fournisseurId, dateLivraisonPrevu, lignes } = req.body;

      if (!fournisseurId || !lignes || lignes.length === 0) {
        return res.status(400).json({ message: 'Fournisseur et lignes requis' });
      }

      const livraison = await Livraison.create({
        numeroBon: `BL-${Date.now()}`,
        fournisseurId,
        dateLivraisonPrevu: dateLivraisonPrevu || new Date(),
        statut: 'brouillon',
        userId: req.user.userId
      });

      // Créer les lignes
      for (const ligne of lignes) {
        await LigneLivraison.create({
          livraisonId: livraison.id,
          medicamentId: ligne.medicamentId,
          quantiteCommandee: ligne.quantiteCommandee,
          quantiteRecue: 0,
          prixUnitaire: ligne.prixUnitaire,
          lot: null,
          datePeremption: null
        });
      }

      res.status(201).json({ message: 'Livraison créée avec succès', livraison });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la création de la livraison' });
    }
  }

  // Détails d'une livraison
  static async getOne(req, res) {
    try {
      const { id } = req.params;
      const livraison = await Livraison.findByPk(id, {
        include: [
          { model: LigneLivraison, include: [{ model: Medicament }] },
          { model: Medicament, as: 'fournisseurDetails' }
        ]
      });

      if (!livraison) {
        return res.status(404).json({ message: 'Livraison non trouvée' });
      }

      // Calculer sous-totaux et total
      const lignesAvecSousTotal = livraison.LigneLivraisons.map(l => ({
        ...l.toJSON(),
        sousTotal: l.quantiteRecue * l.prixUnitaire
      }));

      const totalLivraison = lignesAvecSousTotal.reduce((sum, l) => sum + l.sousTotal, 0);

      res.json({ ...livraison.toJSON(), lignes: lignesAvecSousTotal, totalLivraison });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération de la livraison' });
    }
  }

  // Mettre à jour une livraison
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { dateLivraisonPrevu, lignes } = req.body;

      const livraison = await Livraison.findByPk(id);
      if (!livraison) {
        return res.status(404).json({ message: 'Livraison non trouvée' });
      }

      if (livraison.statut !== 'brouillon') {
        return res.status(400).json({ message: 'Impossible de modifier une livraison non brouillon' });
      }

      if (dateLivraisonPrevu) livraison.dateLivraisonPrevu = dateLivraisonPrevu;
      await livraison.save();

      if (lignes) {
        for (const ligneData of lignes) {
          if (ligneData.id) {
            const ligne = await LigneLivraison.findByPk(ligneData.id);
            if (ligne) {
              if (ligneData.quantiteCommandee) ligne.quantiteCommandee = ligneData.quantiteCommandee;
              if (ligneData.prixUnitaire) ligne.prixUnitaire = ligneData.prixUnitaire;
              await ligne.save();
            }
          } else if (ligneData.medicamentId && ligneData.quantiteCommandee) {
            await LigneLivraison.create({
              livraisonId: id,
              medicamentId: ligneData.medicamentId,
              quantiteCommandee: ligneData.quantiteCommandee,
              quantiteRecue: 0,
              prixUnitaire: ligneData.prixUnitaire || 0
            });
          }
        }
      }

      res.json({ message: 'Livraison mise à jour avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la mise à jour de la livraison' });
    }
  }

  // Réceptionner une livraison
  static async receptionner(req, res) {
    try {
      const { id } = req.params;
      const { lignesRecues } = req.body; // [{ligneId, quantiteRecue, lot, datePeremption}]

      const livraison = await Livraison.findByPk(id, {
        include: [{ model: LigneLivraison }]
      });

      if (!livraison) {
        return res.status(404).json({ message: 'Livraison non trouvée' });
      }

      if (livraison.statut !== 'commande') {
        return res.status(400).json({ message: 'La livraison doit être commandée' });
      }

      // Traiter chaque ligne reçue
      for (const ligneRecue of lignesRecues) {
        const ligne = await LigneLivraison.findByPk(ligneRecue.ligneId);
        if (ligne) {
          ligne.quantiteRecue = ligneRecue.quantiteRecue;
          ligne.lot = ligneRecue.lot;
          ligne.datePeremption = ligneRecue.datePeremption;
          await ligne.save();

          // Créer le stock (niveau grand)
          const medicament = await Medicament.findByPk(ligne.medicamentId);
          await Stock.create({
            medicamentId: ligne.medicamentId,
            niveau: 'grand',
            lot: ligne.lot,
            quantite: ligne.quantiteRecue,
            prixUnitaire: ligne.prixUnitaire,
            valeurTotale: ligne.quantiteRecue * ligne.prixUnitaire,
            datePeremption: ligne.datePeremption,
            alerteStockBas: ligne.quantiteRecue <= (medicament?.seuilAlerteGrand || 100)
          });

          // Créer mouvement
          await MouvementStock.create({
            stockId: ligne.id, // Note: à ajuster selon le vrai stock créé
            type: 'entree',
            quantite: ligne.quantiteRecue,
            motif: `Réception livraison ${livraison.numeroBon}`,
            userId: req.user.userId
          });
        }
      }

      livraison.statut = 'receptionnee';
      livraison.dateReception = new Date();
      await livraison.save();

      res.json({ message: 'Livraison réceptionnée avec succès' });
    } catch (error) {
      console.error('Erreur réception:', error);
      res.status(500).json({ message: 'Erreur lors de la réception' });
    }
  }

  // Commander une livraison
  static async commander(req, res) {
    try {
      const { id } = req.params;
      const livraison = await Livraison.findByPk(id);

      if (!livraison) {
        return res.status(404).json({ message: 'Livraison non trouvée' });
      }

      if (livraison.statut !== 'brouillon') {
        return res.status(400).json({ message: 'Seules les livraisons en brouillon peuvent être commandées' });
      }

      livraison.statut = 'commande';
      livraison.dateCommande = new Date();
      await livraison.save();

      res.json({ message: 'Livraison commandée avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la commande' });
    }
  }

  // Supprimer une livraison (brouillon uniquement)
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const livraison = await Livraison.findByPk(id);

      if (!livraison) {
        return res.status(404).json({ message: 'Livraison non trouvée' });
      }

      if (livraison.statut !== 'brouillon') {
        return res.status(400).json({ message: 'Seules les livraisons en brouillon peuvent être supprimées' });
      }

      await livraison.destroy();
      res.json({ message: 'Livraison supprimée avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la suppression' });
    }
  }
}

module.exports = LivraisonController;
