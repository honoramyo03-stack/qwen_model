import User from './User.js';
import Service from './Service.js';
import Medicament from './Medicament.js';
import Categorie from './Categorie.js';
import Fournisseur from './Fournisseur.js';
import Stock from './Stock.js';
import MouvementStock from './MouvementStock.js';
import Livraison from './Livraison.js';
import LigneLivraison from './LigneLivraison.js';
import Transfert from './Transfert.js';
import LigneTransfert from './LigneTransfert.js';
import DemandeStock from './DemandeStock.js';
import Patient from './Patient.js';
import Ordonnance from './Ordonnance.js';
import LigneOrdonnance from './LigneOrdonnance.js';
import Vente from './Vente.js';
import LigneVente from './LigneVente.js';
import Distribution from './Distribution.js';
import SessionInventaire from './SessionInventaire.js';
import LigneInventaire from './LigneInventaire.js';
import AuditLog from './AuditLog.js';
import Message from './Message.js';

// Relations User - Service
User.belongsTo(Service, { foreignKey: 'serviceId', as: 'service' });
Service.hasMany(User, { foreignKey: 'serviceId', as: 'users' });

// Relations Medicament - Categorie
Medicament.belongsTo(Categorie, { foreignKey: 'categoryId', as: 'categorie' });
Categorie.hasMany(Medicament, { foreignKey: 'categoryId', as: 'medicaments' });

// Relations Stock - Medicament
Stock.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
Medicament.hasMany(Stock, { foreignKey: 'medicamentId', as: 'stocks' });

// Relations MouvementStock
MouvementStock.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
MouvementStock.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
MouvementStock.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Relations Livraison
Livraison.belongsTo(Fournisseur, { foreignKey: 'fournisseurId', as: 'fournisseur' });
Livraison.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Fournisseur.hasMany(Livraison, { foreignKey: 'fournisseurId', as: 'livraisons' });

// Relations LigneLivraison - Livraison
LigneLivraison.belongsTo(Livraison, { foreignKey: 'livraisonId', as: 'livraison' });
LigneLivraison.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
Livraison.hasMany(LigneLivraison, { foreignKey: 'livraisonId', as: 'lignes' });

// Relations Transfert
Transfert.belongsTo(User, { foreignKey: 'userIdDemandeur', as: 'demandeur' });
Transfert.belongsTo(User, { foreignKey: 'userIdValidateur', as: 'validateur' });

// Relations LigneTransfert
LigneTransfert.belongsTo(Transfert, { foreignKey: 'transfertId', as: 'transfert' });
LigneTransfert.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
LigneTransfert.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
Transfert.hasMany(LigneTransfert, { foreignKey: 'transfertId', as: 'lignes' });

// Relations Ordonnance
Ordonnance.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });
Ordonnance.belongsTo(User, { foreignKey: 'prescripteurId', as: 'prescripteur' });
Ordonnance.belongsTo(User, { foreignKey: 'dispensateurId', as: 'dispensateur' });
Patient.hasMany(Ordonnance, { foreignKey: 'patientId', as: 'ordonnances' });

// Relations LigneOrdonnance
LigneOrdonnance.belongsTo(Ordonnance, { foreignKey: 'ordonnanceId', as: 'ordonnance' });
LigneOrdonnance.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
LigneOrdonnance.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
Ordonnance.hasMany(LigneOrdonnance, { foreignKey: 'ordonnanceId', as: 'lignes' });

// Relations Vente
Vente.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });
Vente.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Patient.hasMany(Vente, { foreignKey: 'patientId', as: 'ventes' });

// Relations LigneVente
LigneVente.belongsTo(Vente, { foreignKey: 'venteId', as: 'vente' });
LigneVente.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
LigneVente.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
Vente.hasMany(LigneVente, { foreignKey: 'venteId', as: 'lignes' });

// Relations Distribution
Distribution.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
Distribution.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });
Distribution.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Relations SessionInventaire
SessionInventaire.belongsTo(User, { foreignKey: 'userIdCreateur', as: 'createur' });

// Relations LigneInventaire
LigneInventaire.belongsTo(SessionInventaire, { foreignKey: 'sessionInventaireId', as: 'session' });
LigneInventaire.belongsTo(Stock, { foreignKey: 'stockId', as: 'stock' });
LigneInventaire.belongsTo(Medicament, { foreignKey: 'medicamentId', as: 'medicament' });
LigneInventaire.belongsTo(User, { foreignKey: 'userIdCompteur', as: 'compteur' });
SessionInventaire.hasMany(LigneInventaire, { foreignKey: 'sessionInventaireId', as: 'lignes' });

// Relations AuditLog
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Relations Message
Message.belongsTo(User, { foreignKey: 'expediteurId', as: 'expediteur' });
Message.belongsTo(User, { foreignKey: 'destinataireId', as: 'destinataire' });

export default {
  User,
  Service,
  Medicament,
  Categorie,
  Fournisseur,
  Stock,
  MouvementStock,
  Livraison,
  LigneLivraison,
  Transfert,
  LigneTransfert,
  DemandeStock,
  Patient,
  Ordonnance,
  LigneOrdonnance,
  Vente,
  LigneVente,
  Distribution,
  SessionInventaire,
  LigneInventaire,
  AuditLog,
  Message
};
