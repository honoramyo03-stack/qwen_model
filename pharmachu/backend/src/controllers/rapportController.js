const { MouvementStock, Stock, Medicament, Vente, Ordonnance } = require('../models');
const { Op, fn, col } = require('sequelize');

class RapportController {
  static async journalier(req, res) {
    try {
      const { date } = req.query;
      const targetDate = date ? new Date(date) : new Date();
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      const mouvements = await MouvementStock.findAll({
        where: { createdAt: { [Op.gte]: targetDate, [Op.lt]: nextDay } },
        include: [{ model: Stock, include: [{ model: Medicament }] }]
      });
      
      const ventes = await Vente.findAll({
        where: { createdAt: { [Op.gte]: targetDate, [Op.lt]: nextDay } },
        include: [{ model: Medicament, as: 'vendeurDetails' }]
      });
      
      const entrees = mouvements.filter(m => m.type === 'entree').reduce((sum, m) => sum + m.quantite, 0);
      const sorties = mouvements.filter(m => ['sortie', 'transfert_sortie'].includes(m.type)).reduce((sum, m) => sum + m.quantite, 0);
      const totalVentes = ventes.reduce((sum, v) => sum + v.montantTotal, 0);
      
      res.json({ date: targetDate, entrees, sorties, ventes: ventes.length, totalVentes });
    } catch (error) { res.status(500).json({ message: 'Erreur rapport journalier' }); }
  }

  static async stock(req, res) {
    try {
      const stocks = await Stock.findAll({
        where: { quantite: { [Op.gt]: 0 } },
        include: [{ model: Medicament }],
        order: [['niveau', 'ASC'], ['datePeremption', 'ASC']]
      });
      
      const parNiveau = {
        grand: stocks.filter(s => s.niveau === 'grand'),
        petit: stocks.filter(s => s.niveau === 'petit'),
        disp: stocks.filter(s => s.niveau === 'disp')
      };
      
      res.json({ stocks, parNiveau });
    } catch (error) { res.status(500).json({ message: 'Erreur état du stock' }); }
  }
}
module.exports = RapportController;
