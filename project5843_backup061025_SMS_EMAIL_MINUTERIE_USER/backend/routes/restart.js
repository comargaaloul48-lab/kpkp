const express = require('express');
const { Server, RestartLog } = require('../models');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { executeRestart } = require('../services/restartService');

const router = express.Router();

// POST /restart
router.post('/', [
  authenticateToken,
  requirePermission('canRestart')
], async (req, res) => {
  try {
    let { serverIds } = req.body;

    if (!serverIds || serverIds.length === 0) {
      return res.status(400).json({ error: 'Server IDs are required' });
    }

    if (!Array.isArray(serverIds)) {
      serverIds = [serverIds];
    }

    // Récupération des serveurs actifs
    const servers = await Server.findAll({
      where: { id: serverIds.map(s => s.id), isActive: true }
    });

    // Merge delays envoyés depuis le front
    const serversWithScript = servers.map(s => {
      const frontServer = serverIds.find(f => f.id === s.id);
      return {
        ...s.dataValues,
        restartDelay: frontServer?.restartDelay || 0 // récupère la valeur du front
      };
    }).filter(s => s.scriptPath);

    if (serversWithScript.length === 0) {
      return res.status(400).json({ error: 'No servers with script defined' });
    }

    // Création du log de redémarrage
    const restartLog = await RestartLog.create({
      userId: req.user.userId,
      serverIds: serversWithScript.map(s => s.id),
      status: 'started'
    });

    // Lancement du processus async
    executeRestart(serversWithScript, restartLog, req.app.get('io'));

    res.json({
      message: 'Restart initiated successfully',
      logId: restartLog.id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
