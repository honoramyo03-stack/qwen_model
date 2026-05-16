import AuditLog from '../models/AuditLog.js';

/**
 * Middleware de journalisation d'audit
 * @param {string} entity - Type d'entité (ex: 'medicament', 'stock')
 * @param {string} action - Action effectuée (ex: 'create', 'update', 'delete')
 */
export const audit = (entity, action) => {
  return async (req, res, next) => {
    // Sauvegarder la méthode originale pour intercepter la réponse
    const originalJson = res.json;
    
    res.json = async function(data) {
      try {
        // Créer une entrée d'audit
        await AuditLog.create({
          userId: req.user?.id || null,
          action,
          entity,
          entityId: req.params.id || null,
          ancienneValeur: req.body.ancienneValeur || null,
          nouvelleValeur: data?.data || null,
          ip: req.ip || req.connection.remoteAddress,
          userAgent: req.get('user-agent'),
          description: `${action} sur ${entity}`
        });
      } catch (error) {
        // Ne pas bloquer si l'audit échoue
        console.error('Erreur lors de la journalisation d\'audit:', error);
      }
      
      // Appeler la méthode originale
      return originalJson.call(this, data);
    };
    
    next();
  };
};

/**
 * Fonction utilitaire pour créer un log d'audit manuellement
 */
export const logAudit = async (options) => {
  try {
    await AuditLog.create(options);
  } catch (error) {
    console.error('Erreur lors de la création du log d\'audit:', error);
  }
};
