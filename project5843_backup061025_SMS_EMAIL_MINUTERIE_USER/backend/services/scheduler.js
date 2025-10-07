const { ScheduledTask, Server, User } = require('../models');
const { executeRestart } = require('./restartService');
const { sendScheduledRestartNotification } = require('./emailService');
const { sendSMS } = require('./smsService'); // âœ… utilisation du service SMS existant
const logger = require('../utils/logger');

let io;
const scheduledJobs = new Map();

// ======================
// Initialisation
// ======================
const initializeScheduler = (socketIo) => {
  io = socketIo;
  logger.info('Scheduler service initialized');
  loadScheduledTasks();
};

// ======================
// Charger les tÃ¢ches
// ======================
const loadScheduledTasks = async () => {
  try {
    const tasks = await ScheduledTask.findAll({
      where: { status: 'pending' }
    });

    for (const task of tasks) {
      await scheduleTask(task);
    }

    logger.info(`Loaded ${tasks.length} scheduled tasks`);
  } catch (error) {
    logger.error('Failed to load scheduled tasks:', error);
  }
};

// ======================
// Planifier une tÃ¢che
// ======================
const scheduleTask = async (task) => {
  try {
    const scheduledTime = new Date(task.scheduledTime);
    const now = new Date();

    if (scheduledTime <= now) {
      logger.warn(`Task ${task.id} is scheduled in the past, skipping`);
      await task.update({ status: 'failed' });
      return;
    }

    const delay = scheduledTime.getTime() - now.getTime();

    const jobId = setTimeout(async () => {
      await executeScheduledTask(task);
    }, delay);

    scheduledJobs.set(task.id, jobId);
    logger.info(`Task ${task.id} scheduled to run at ${scheduledTime}`);

  } catch (error) {
    logger.error(`Failed to schedule task ${task.id}:`, error);
  }
};

// ======================
// ExÃ©cution de la tÃ¢che
// ======================
const executeScheduledTask = async (task) => {
  try {
    logger.info(`í ½íº€ Executing scheduled task: ${task.name}`);

    const servers = await Server.findAll({
      where: { id: task.serverIds, isActive: true }
    });

    if (servers.length === 0) {
      logger.warn(`No active servers found for task ${task.id}`);
      await task.update({ status: 'failed' });
      return;
    }

    // Email notification
    if (task.emailNotification && task.notificationEmails.length > 0) {
      await sendScheduledRestartNotification(task, task.notificationEmails);
    }

    // Restart log
    const { RestartLog } = require('../models');
    const restartLog = await RestartLog.create({
      userId: task.createdBy,
      serverIds: task.serverIds,
      status: 'started',
      isScheduled: true
    });

    // Execute restart
    await executeRestart(servers, restartLog, io);

    // ======================
    // SMS Notification
    // ======================
    const user = await User.findByPk(task.createdBy);
    let targetNumber;

    if (user && user.phoneNumber) {
      targetNumber = user.phoneNumber;
      logger.info(`í ½í³± NumÃ©ro utilisateur trouvÃ©: ${targetNumber}`);
    } else {
      targetNumber = "58434532"; // fallback test number
      logger.warn(`âš ï¸ Aucun numÃ©ro utilisateur trouvÃ©, fallback sur ${targetNumber}`);
    }

    // Envoi du SMS via smsService.js
    await sendSMS(targetNumber, `Bonjour, la tÃ¢che "${task.name}" a Ã©tÃ© exÃ©cutÃ©e avec succÃ¨s.`);

    // Update task status
    await task.update({ status: 'completed' });
    scheduledJobs.delete(task.id);

    logger.info(`âœ… Scheduled task ${task.name} completed successfully`);

  } catch (error) {
    logger.error(`âŒ Failed to execute scheduled task ${task.id}:`, error);
    await task.update({ status: 'failed' });
    scheduledJobs.delete(task.id);
  }
};

// ======================
// Annuler une tÃ¢che
// ======================
const cancelScheduledTask = async (taskId) => {
  const jobId = scheduledJobs.get(taskId);
  if (jobId) {
    clearTimeout(jobId);
    scheduledJobs.delete(taskId);
    logger.info(`Cancelled scheduled task ${taskId}`);
  }
};

module.exports = {
  initializeScheduler,
  scheduleTask,
  cancelScheduledTask
};
