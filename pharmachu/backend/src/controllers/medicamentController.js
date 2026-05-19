const { Medicament, Categorie, Fournisseur, Stock } = require('../models');
const { Op } = require('sequelize');

class MedicamentController {
  // Liste complète des médicaments avec filtres
  static async list(req, res) {
    try {
      const { search, categorie, forme, prescription, page = 1, limit = 50 } = req.query;
      const offset = (page - 1) * limit;

      const where = {};
      if (search) {
        where[Op.or] = [
          { dci: { [Op.iLike]: `%${search}%` } },
          { nomMarque: { [Op.iLike]: `%${search}%` } },
          { codeInterne: { [Op.iLike]: `%${search}%` } },
          { codeBarres: { [Op.iLike]: `%${search}%` } }
        ];
      }
      if (categorie) where.categorieId = categorie;
      if (forme) where.forme = forme;
      if (prescription !== undefined) where.prescriptionObligatoire = prescription === 'true';

      const { count, rows } = await Medicament.findAndCountAll({
        where,
        include: [
          { model: Categorie, attributes: ['id', 'nom', 'code'] },
          { model: Fournisseur, attributes: ['id', 'nom'] }
        ],
        order: [['dci', 'ASC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit),
        medicaments: rows
      });
    } catch (error) {
      console.error('Erreur liste médicaments:', error);
      res.status(500).json({ message: 'Erreur lors de la récupération des médicaments' });
    }
  }

  // Créer un médicament
  static async create(req, res) {
    try {
      const { 
        dci, nomMarque, codeBarres, forme, dosage, conditionnement, 
        voieAdministration, prixUnitaire, categorieId, fournisseurId, 
        prescriptionObligatoire, seuilAlerteGrand, seuilAlertePetit, seuilAlerteDisp 
      } = req.body;

      if (!dci || !forme || !prixUnitaire) {
        return res.status(400).json({ message: 'Champs requis manquants' });
      }

      // Génération code interne automatique
      const count = await Medicament.count();
      const codeInterne = `MED-${String(count + 1).padStart(5, '0')}`;

      const medicament = await Medicament.create({
        dci,
        nomMarque,
        codeInterne,
        codeBarres,
        forme,
        dosage,
        conditionnement,
        voieAdministration,
        prixUnitaire,
        categorieId,
        fournisseurId,
        prescriptionObligatoire: prescriptionObligatoire !== undefined ? prescriptionObligatoire : false,
        seuilAlerteGrand: seuilAlerteGrand || 100,
        seuilAlertePetit: seuilAlertePetit || 50,
        seuilAlerteDisp: seuilAlerteDisp || 20
      });

      res.status(201).json({
        message: 'Médicament créé avec succès',
        medicament
      });
    } catch (error) {
      console.error('Erreur création médicament:', error);
      res.status(500).json({ message: 'Erreur lors de la création du médicament' });
    }
  }

  // Détails d'un médicament
  static async getOne(req, res) {
    try {
      const { id } = req.params;
      
      const medicament = await Medicament.findByPk(id, {
        include: [
          { model: Categorie },
          { model: Fournisseur },
          { model: Stock, where: { quantite: { [Op.gt]: 0 } }, required: false }
        ]
      });

      if (!medicament) {
        return res.status(404).json({ message: 'Médicament non trouvé' });
      }

      res.json(medicament);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du médicament' });
    }
  }

  // Mettre à jour un médicament
  static async update(req, res) {
    try {
      const { id } = req.params;
      const medicament = await Medicament.findByPk(id);

      if (!medicament) {
        return res.status(404).json({ message: 'Médicament non trouvé' });
      }

      const { 
        nomMarque, codeBarres, forme, dosage, conditionnement, 
        voieAdministration, prixUnitaire, categorieId, fournisseurId, 
        prescriptionObligatoire, seuilAlerteGrand, seuilAlertePetit, seuilAlerteDisp 
      } = req.body;

      if (nomMarque !== undefined) medicament.nomMarque = nomMarque;
      if (codeBarres !== undefined) medicament.codeBarres = codeBarres;
      if (forme !== undefined) medicament.forme = forme;
      if (dosage !== undefined) medicament.dosage = dosage;
      if (conditionnement !== undefined) medicament.conditionnement = conditionnement;
      if (voieAdministration !== undefined) medicament.voieAdministration = voieAdministration;
      if (prixUnitaire !== undefined) medicament.prixUnitaire = prixUnitaire;
      if (categorieId !== undefined) medicament.categorieId = categorieId;
      if (fournisseurId !== undefined) medicament.fournisseurId = fournisseurId;
      if (prescriptionObligatoire !== undefined) medicament.prescriptionObligatoire = prescriptionObligatoire;
      if (seuilAlerteGrand !== undefined) medicament.seuilAlerteGrand = seuilAlerteGrand;
      if (seuilAlertePetit !== undefined) medicament.seuilAlertePetit = seuilAlertePetit;
      if (seuilAlerteDisp !== undefined) medicament.seuilAlerteDisp = seuilAlerteDisp;

      await medicament.save();

      res.json({ message: 'Médicament mis à jour avec succès', medicament });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la mise à jour du médicament' });
    }
  }

  // Supprimer un médicament
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const medicament = await Medicament.findByPk(id);

      if (!medicament) {
        return res.status(404).json({ message: 'Médicament non trouvé' });
      }

      // Vérifier s'il y a du stock
      const stockCount = await Stock.count({ where: { medicamentId: id } });
      if (stockCount > 0) {
        return res.status(400).json({ message: 'Impossible de supprimer: du stock existe pour ce médicament' });
      }

      await medicament.destroy();
      res.json({ message: 'Médicament supprimé avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la suppression du médicament' });
    }
  }

  // Catalogue DCI pour autocomplete (165 médicaments)
  static async getDCICatalogue(req, res) {
    try {
      const { search } = req.query;
      
      const where = {};
      if (search) {
        where[Op.or] = [
          { dci: { [Op.iLike]: `%${search}%` } },
          { nomMarque: { [Op.iLike]: `%${search}%` } }
        ];
      }

      const medicaments = await Medicament.findAll({
        where,
        attributes: ['id', 'dci', 'nomMarque', 'forme', 'dosage', 'conditionnement', 'prixUnitaire'],
        limit: 80,
        order: [['dci', 'ASC']]
      });

      res.json(medicaments);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du catalogue DCI' });
    }
  }

  // Stock disponible pour un médicament
  static async getStockDisponible(req, res) {
    try {
      const { id } = req.params;
      const { niveau } = req.query;

      const medicament = await Medicament.findByPk(id);
      if (!medicament) {
        return res.status(404).json({ message: 'Médicament non trouvé' });
      }

      const where = { medicamentId: id, quantite: { [Op.gt]: 0 } };
      if (niveau) where.niveau = niveau;

      const stocks = await Stock.findAll({
        where,
        order: [['datePeremption', 'ASC']]
      });

      const totalStock = stocks.reduce((sum, s) => sum + s.quantite, 0);

      res.json({
        medicament: {
          id: medicament.id,
          dci: medicament.dci,
          nomMarque: medicament.nomMarque
        },
        stockTotal: totalStock,
        parNiveau: {
          grand: stocks.filter(s => s.niveau === 'grand').reduce((sum, s) => sum + s.quantite, 0),
          petit: stocks.filter(s => s.niveau === 'petit').reduce((sum, s) => sum + s.quantite, 0),
          disp: stocks.filter(s => s.niveau === 'disp').reduce((sum, s) => sum + s.quantite, 0)
        },
        lots: stocks
      });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du stock' });
    }
  }

  // Liste des catégories
  static async getCATEGORIES(req, res) {
    try {
      const categories = await Categorie.findAll({
        order: [['nom', 'ASC']]
      });
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des catégories' });
    }
  }

  // Liste des fournisseurs
  static async getFournisseurs(req, res) {
    try {
      const fournisseurs = await Fournisseur.findAll({
        order: [['nom', 'ASC']]
      });
      res.json(fournisseurs);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des fournisseurs' });
    }
  }

  // Créer une catégorie
  static async createCategorie(req, res) {
    try {
      const { nom, code, description } = req.body;

      if (!nom || !code) {
        return res.status(400).json({ message: 'Nom et code requis' });
      }

      const categorie = await Categorie.create({ nom, code, description });
      res.status(201).json({ message: 'Catégorie créée avec succès', categorie });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la création de la catégorie' });
    }
  }

  // Créer un fournisseur
  static async createFournisseur(req, res) {
    try {
      const { nom, adresse, telephone, email, contact } = req.body;

      if (!nom) {
        return res.status(400).json({ message: 'Nom requis' });
      }

      const fournisseur = await Fournisseur.create({ nom, adresse, telephone, email, contact });
      res.status(201).json({ message: 'Fournisseur créé avec succès', fournisseur });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la création du fournisseur' });
    }
  }
}

module.exports = MedicamentController;
