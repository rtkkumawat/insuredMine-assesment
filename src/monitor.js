// Starts the server as a child process and restarts it when its CPU usage goes above the limit.
// CPU is checked from here and not inside the server, because a busy server can't run its own timers.
require('dotenv').config();
const path = require('path');
const { fork } = require('child_process');
const pidusage = require('pidusage');

const CPU_LIMIT = Number(process.env.CPU_LIMIT) || 70;
const CHECK_INTERVAL = Number(process.env.CPU_CHECK_INTERVAL_MS) || 1000;
const MAX_HIGH_READINGS = Number(process.env.CPU_HIGH_READINGS) || 3;
const STARTUP_DELAY = Number(process.env.CPU_STARTUP_DELAY_MS) || 5000;
const SERVER_FILE = process.env.SERVER_FILE || path.join(__dirname, 'server.js');

let server = null;
let startedAt = 0;
let highReadings = 0;
let restarting = false;
let stopping = false;

const log = (msg) => console.log(`[monitor] ${new Date().toISOString()} ${msg}`);

const startServer = () => {
  server = fork(SERVER_FILE);
  startedAt = Date.now();
  highReadings = 0;
  log(`server started, pid ${server.pid}`);

  server.on('exit', (code) => {
    pidusage.clear();
    server = null;

    if (stopping) return process.exit(0);

    if (restarting) {
      restarting = false;
      return startServer();
    }

    log(`server crashed with code ${code}, restarting in 2s`);
    setTimeout(startServer, 2000);
  });
};

const killServer = () => {
  const child = server;
  child.kill('SIGTERM');

  // force kill if it doesn't stop by itself
  setTimeout(() => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }, 5000);
};

const checkCpu = async () => {
  if (!server || restarting) return;
  if (Date.now() - startedAt < STARTUP_DELAY) return;

  try {
    const { cpu } = await pidusage(server.pid);

    if (cpu >= CPU_LIMIT) {
      highReadings++;
      log(`CPU at ${cpu.toFixed(1)}% (${highReadings}/${MAX_HIGH_READINGS})`);

      if (highReadings >= MAX_HIGH_READINGS) {
        log(`CPU above ${CPU_LIMIT}%, restarting server`);
        restarting = true;
        killServer();
      }
    } else {
      highReadings = 0;
    }
  } catch (err) {
    // server exited between checks, exit handler will deal with it
  }
};

setInterval(checkCpu, CHECK_INTERVAL);

const shutdown = () => {
  stopping = true;
  if (server) killServer();
  else process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

log(`watching CPU, limit ${CPU_LIMIT}%`);
startServer();
