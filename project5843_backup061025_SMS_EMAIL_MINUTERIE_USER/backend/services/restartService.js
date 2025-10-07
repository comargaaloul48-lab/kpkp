const { spawn } = require('child_process');
const { RestartLog } = require('../models');
const logger = require('../utils/logger');

const executeRestart = async (servers, restartLog, io) => {
  try {
    const details = { servers: [], errors: [] };

    // Orchestration : ordre
    servers.sort((a, b) => a.restartOrder - b.restartOrder);

    io.emit('restart-status', {
      logId: restartLog.id,
      status: 'started',
      message: 'Restart process initiated'
    });

    for (const server of servers) {
      try {
        // Pause avant l'exécution du script
        if (server.restartDelay > 0) {
          logger.info(`Waiting ${server.restartDelay}s before restarting ${server.name}`);
          await new Promise(resolve => setTimeout(resolve, server.restartDelay * 1000));
        }

        logger.info(`Executing script on server: ${server.name} (${server.hostname})`);

        const pingResult = await pingServer(server.hostname);
        if (!pingResult) throw new Error('Server is not reachable');

        if (!server.scriptPath) throw new Error('Aucun script défini pour ce serveur');

        await executeSSHScript(server, server.scriptPath);

        details.servers.push({
          id: server.id,
          name: server.name,
          hostname: server.hostname,
          status: 'success',
          timestamp: new Date()
        });

        io.emit('restart-status', {
          logId: restartLog.id,
          serverId: server.id,
          status: 'restarted',
          message: `Script executed successfully on ${server.name}`
        });

      } catch (error) {
        logger.error(`Failed on ${server.name}:`, error);
        details.errors.push({
          serverId: server.id,
          serverName: server.name,
          error: error.message
        });

        io.emit('restart-status', {
          logId: restartLog.id,
          serverId: server.id,
          status: 'error',
          message: `Failed on ${server.name}: ${error.message}`
        });
      }
    }

    const status = details.errors.length === 0 ? 'completed' : 'failed';
    await restartLog.update({ status, details, endTime: new Date() });

    io.emit('restart-status', {
      logId: restartLog.id,
      status,
      message: `Restart process ${status}`,
      details
    });

  } catch (error) {
    logger.error('Restart process failed:', error);
    await restartLog.update({ status: 'failed', details: { error: error.message }, endTime: new Date() });

    io.emit('restart-status', {
      logId: restartLog.id,
      status: 'failed',
      message: `Restart process failed: ${error.message}`
    });
  }
};

const pingServer = (hostname) => {
  return new Promise(resolve => {
    const ping = spawn('ping', ['-c', '1', hostname]);
    ping.on('close', code => resolve(code === 0));
  });
};

const executeSSHScript = (server, scriptPath) => {
  return new Promise((resolve, reject) => {
    const ssh = spawn('ssh', [
      '-o', 'StrictHostKeyChecking=no',
      '-o', 'ConnectTimeout=10',
      '-o', 'HostKeyAlgorithms=+ssh-rsa',
      `root@${server.hostname}`,
      `bash ${scriptPath}`
    ]);

    let error = '';
    ssh.stderr.on('data', data => { error += data.toString(); });

    ssh.on('close', code => {
      if (code === 0) resolve(true);
      else reject(new Error(error || `SSH command failed with code ${code}`));
    });
  });
};

module.exports = { executeRestart };
