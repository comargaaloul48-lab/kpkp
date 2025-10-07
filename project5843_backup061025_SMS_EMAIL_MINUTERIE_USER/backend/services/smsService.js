const http = require('http');
const logger = require('../utils/logger');

/**
 * Envoie un SMS via l'API COMAR
 * @param {string} phoneNumber 
 * @param {string} messageText 
 */
const sendSMS = (phoneNumber, messageText) => {
  if (!phoneNumber || !messageText) return;
  if (messageText.length > 150) messageText = messageText.substring(0, 150);

  const data = JSON.stringify({
    messageText,
    phoneNumber,
    source: 'COMAR'
  });

  const options = {
    hostname: '197.5.145.178',
    port: 7080,
    path: '/dsms-api/rest/campagnetemplate/sendregistersms',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data)
    }
  };

  const req = http.request(options, (res) => {
    let responseBody = '';
    res.on('data', (chunk) => responseBody += chunk);
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        logger.info(`SMS envoyé à ${phoneNumber}`);
      } else {
        logger.error(`Erreur HTTP ${res.statusCode} en envoyant SMS à ${phoneNumber}: ${responseBody}`);
      }
    });
  });

  req.on('error', (err) => {
    logger.error(`Erreur en envoyant SMS à ${phoneNumber}: ${err.message}`);
  });

  req.write(data);
  req.end();
};

module.exports = { sendSMS };