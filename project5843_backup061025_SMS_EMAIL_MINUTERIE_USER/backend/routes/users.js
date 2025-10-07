const express = require('express');
const bcrypt = require('bcryptjs');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
// Ajoute cette ligne au début de routes/users.js
const { User, Server } = require('../models');

const router = express.Router();

// Get all users (Admin only)
router.get('/', [authenticateToken, requirePermission('canManageUsers')], async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['username', 'ASC']],
      include: [{ model: Server }]
    });
    res.json(users);
  } catch (error) {
    console.error('API /users ERROR:', error); // <-- AJOUTE CE LOG
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /users/:id/servers
router.get('/:id/servers', authenticateToken, async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    include: [{ model: Server }]
  });
  res.json(user.Servers); // ou user.getServers()
});

// Update user + association serveurs
router.put('/:id', [
  authenticateToken,
  requirePermission('canManageUsers'),
  body('username').isLength({ min: 3 }).trim().escape(),
  body('email').isEmail().normalizeEmail(),
  body('phoneNumber').notEmpty().trim().escape()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    // Mettre à jour les champs
    user.username = req.body.username;
    user.email = req.body.email;
    user.phoneNumber = req.body.phoneNumber;
    user.role = req.body.role;
    user.permissions = req.body.permissions;
    user.isActive = req.body.isActive;
    if (req.body.password) user.password = await bcrypt.hash(req.body.password, 12);

    await user.save();

    // Gérer l'association des serveurs
    if (req.body.serverIds) {
      await user.setServers(req.body.serverIds);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});


module.exports = router;
