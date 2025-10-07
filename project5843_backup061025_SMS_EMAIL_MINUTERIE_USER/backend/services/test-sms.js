const http = require('http');

// === Fonction sendSMS pour test ===
const sendSMS = (phoneNumber, messageText) => {
  if (!phoneNumber || !messageText) {
    console.error("Numéro ou message manquant !");
    return;
  }

  if (messageText.length > 150) {
    messageText = messageText.substring(0, 150);
  }

  const data = JSON.stringify({
    messageText,
    phoneNumber,   // garder tel quel comme dans ton PowerShell
    source: 'BUBUDUDU' // identique à ton test PS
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

  console.log("=== Requête SMS ===");
  console.log("URL :", `http://${options.hostname}:${options.port}${options.path}`);
  console.log("Payload :", data);

  const req = http.request(options, (res) => {
    let responseBody = '';
    res.on('data', (chunk) => (responseBody += chunk));
    res.on('end', () => {
      console.log("=== Réponse HTTP ===");
      console.log("Code:", res.statusCode);
      console.log("Body:", responseBody);
    });
  });

  req.on('error', (err) => {
    console.error("Erreur Node.js :", err.message);
  });

  req.write(data);
  req.end();
};

// === Test d'envoi ===
const phone = "58434532"; // sans 216 comme dans ton PowerShell
const msg = "schiii schiiiii";

sendSMS(phone, msg);
