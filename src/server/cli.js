const path = require('path');
const { BloxForgeServer, getLocalIPs } = require('./server');

const portArgIdx = process.argv.indexOf('--port');
const port = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) || 3000 : Number(process.env.PORT) || 3000;

const server = new BloxForgeServer({
  port,
  worldsDir: path.join(__dirname, '..', '..', 'worlds')
});

server
  .start()
  .then((boundPort) => {
    console.log(`NexaBlox Multiplayer Server running on port ${boundPort}`);
    console.log(`Local: ws://127.0.0.1:${boundPort}`);
    for (const ip of getLocalIPs()) {
      console.log(`LAN:   ws://${ip}:${boundPort}`);
    }
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
