const express = require('express');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');// ... autres imports
const { User, Server } = require('../models');
const router = express.Router();

// Get all servers
router.get('/', authenticateToken, async (req, res) => {
  try {
    const servers = await Server.findAll({
      order: [['name', 'ASC']]
    });
    res.json(servers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add server
router.post('/', [
  authenticateToken,
  requirePermission('canManageServers'),
  body('name').isLength({ min: 1 }).trim().escape(),
  body('hostname').isLength({ min: 1 }).trim(),
  body('ipAddress').isIP(),
  body('port').isInt({ min: 1, max: 65535 }),
  body('scriptPath').optional().isString().trim() // <-- nouveau champ
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const server = await Server.create(req.body);
    res.status(201).json(server);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});


// Récupérer la liste des serveurs associés à un utilisateur
router.get('/by-user/:userId', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.params.userId, {
      include: [{ model: Server }]
    });
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(user.Servers);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Associer des serveurs à un utilisateur
router.post('/assign-to-user', authenticateToken, async (req, res) => {
  const { userId, serverIds } = req.body;
  try {
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    await user.setServers(serverIds); // Remplace les associations
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});


// Update server
router.put('/:id', [
  authenticateToken,
  requirePermission('canManageServers'),
  body('name').isLength({ min: 1 }).trim().escape(),
  body('hostname').isLength({ min: 1 }).trim(),
  body('ipAddress').isIP(),
  body('port').isInt({ min: 1, max: 65535 }),
  body('scriptPath').optional().isString().trim() // <-- nouveau champ
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const [updated] = await Server.update(req.body, {
      where: { id: req.params.id }
    });
    
    if (!updated) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    const server = await Server.findByPk(req.params.id);
    res.json(server);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete server
router.delete('/:id', [
  authenticateToken,
  requirePermission('canManageServers')
], async (req, res) => {
  try {
    const deleted = await Server.destroy({
      where: { id: req.params.id }
    });
    
    if (!deleted) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    res.json({ message: 'Server deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
