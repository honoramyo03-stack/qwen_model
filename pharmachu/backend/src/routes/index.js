const express = require('express');
const router = express.Router();

// Import des contrôleurs
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const medicamentController = require('../controllers/medicamentController');
const stockController = require('../controllers/stockController');
const livraisonController = require('../controllers/livraisonController');
const transfertController = require('../controllers/transfertController');
const dispensationController = require('../controllers/dispensationController');
const inventaireController = require('../controllers/inventaireController');
const rapportController = require('../controllers/rapportController');
const chatController = require('../controllers/chatController');

// Middleware d'authentification
const authMiddleware = require('../middleware/auth');

// Routes Auth
router.post('/auth/login', authController.login);
router.post('/auth/refresh', authController.refreshToken);
router.post('/auth/logout', authMiddleware, authController.logout);
router.post('/auth/inscription', authController.register);
router.post('/auth/verifier-sms', authController.verifySMS);
router.get('/auth/me', authMiddleware, authController.getProfile);
router.put('/auth/profil', authMiddleware, authController.updateProfile);
router.put('/auth/password', authMiddleware, authController.changePassword);

// Routes Users (Admin)
router.get('/users/list', authMiddleware, userController.list);
router.post('/users/list', authMiddleware, userController.create);
router.get('/users/list/:id', authMiddleware, userController.getOne);
router.put('/users/list/:id', authMiddleware, userController.update);
router.post('/users/list/:id/reset-password', authMiddleware, userController.resetPassword);
router.delete('/users/list/:id', authMiddleware, userController.delete);
router.post('/users/reinitialiser-comptes', authMiddleware, userController.resetAllAccounts);
router.get('/users/audit', authMiddleware, userController.getAuditLog);
router.get('/users/services', authMiddleware, userController.getServices);

// Routes Medicaments
router.get('/medicaments/liste', authMiddleware, medicamentController.list);
router.post('/medicaments/liste', authMiddleware, medicamentController.create);
router.get('/medicaments/liste/:id', authMiddleware, medicamentController.getOne);
router.put('/medicaments/liste/:id', authMiddleware, medicamentController.update);
router.delete('/medicaments/liste/:id', authMiddleware, medicamentController.delete);
router.get('/medicaments/dci-catalogue', authMiddleware, medicamentController.getDCICatalogue);
router.get('/medicaments/liste/:id/stock_disponible', authMiddleware, medicamentController.getStockDisponible);
router.get('/medicaments/categories', authMiddleware, medicamentController.getCATEGORIES);
router.get('/medicaments/fournisseurs', authMiddleware, medicamentController.getFournisseurs);
router.post('/medicaments/categories', authMiddleware, medicamentController.createCategorie);
router.post('/medicaments/fournisseurs', authMiddleware, medicamentController.createFournisseur);

// Routes Stock
router.get('/stock/disponible', authMiddleware, stockController.getDisponible);
router.get('/stock/disponible/tableau_de_bord', authMiddleware, stockController.getTableauDeBord);
router.get('/stock/disponible/notifications', authMiddleware, stockController.getNotifications);
router.get('/stock/disponible/peremptions', authMiddleware, stockController.getPeremptions);
router.get('/stock/disponible/programmes', authMiddleware, stockController.getProgrammes);
router.patch('/stock/disponible/:id/set_programme', authMiddleware, stockController.setProgramme);
router.post('/stock/mouvements', authMiddleware, stockController.createMouvement);

// Routes Livraisons
router.get('/stock/livraisons', authMiddleware, livraisonController.list);
router.post('/stock/livraisons', authMiddleware, livraisonController.create);
router.get('/stock/livraisons/:id', authMiddleware, livraisonController.getOne);
router.put('/stock/livraisons/:id', authMiddleware, livraisonController.update);
router.post('/stock/livraisons/:id/commander', authMiddleware, livraisonController.commander);
router.post('/stock/livraisons/:id/receptionner', authMiddleware, livraisonController.receptionner);
router.delete('/stock/livraisons/:id', authMiddleware, livraisonController.delete);

// Routes Transferts
router.get('/stock/transferts', authMiddleware, transfertController.list);
router.post('/stock/transferts', authMiddleware, transfertController.create);
router.post('/stock/transferts/:id/valider', authMiddleware, transfertController.valider);
router.post('/stock/transferts/:id/rejeter', authMiddleware, transfertController.rejeter);
router.get('/stock/demandes', authMiddleware, transfertController.getDemandes);
router.post('/stock/demandes', authMiddleware, transfertController.createDemande);

// Routes Dispensation
router.get('/dispensation/patients', authMiddleware, dispensationController.listPatients);
router.post('/dispensation/patients', authMiddleware, dispensationController.createPatient);
router.get('/dispensation/ordonnances', authMiddleware, dispensationController.listOrdonnances);
router.post('/dispensation/ordonnances', authMiddleware, dispensationController.createOrdonnance);
router.post('/dispensation/ordonnances/:id/dispenser', authMiddleware, dispensationController.dispenserLigne);
router.get('/dispensation/ventes', authMiddleware, dispensationController.listVentes);
router.post('/dispensation/ventes', authMiddleware, dispensationController.createVente);
router.get('/dispensation/distributions', authMiddleware, dispensationController.listDistributions);
router.post('/dispensation/distributions', authMiddleware, dispensationController.createDistribution);

// Routes Inventaire
router.get('/inventaire/sessions', authMiddleware, inventaireController.listSessions);
router.post('/inventaire/sessions', authMiddleware, inventaireController.createSession);
router.get('/inventaire/sessions/:id', authMiddleware, inventaireController.getSession);
router.post('/inventaire/comptage', authMiddleware, inventaireController.saisirComptage);
router.post('/inventaire/sessions/:id/valider', authMiddleware, inventaireController.validerSession);

// Routes Rapports
router.get('/rapports/journalier', authMiddleware, rapportController.journalier);
router.get('/rapports/stock', authMiddleware, rapportController.stock);

// Routes Chat
router.get('/chat/messages', authMiddleware, chatController.listMessages);
router.post('/chat/messages', authMiddleware, chatController.envoyerMessage);
router.patch('/chat/messages/:id/lu', authMiddleware, chatController.marquerLu);

module.exports = router;
