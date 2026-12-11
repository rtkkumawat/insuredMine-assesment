const path = require('path');
const { spawn } = require('child_process');

const monitorFile = path.join(__dirname, '../../src/monitor.js');

// runs the monitor with a fake server and collects its log until `done` returns true
const runMonitor = (serverFile, done, timeout) =>
  new Promise((resolve) => {
    const proc = spawn(process.execPath, [monitorFile], {
      env: {
        ...process.env,
        SERVER_FILE: serverFile,
        CPU_LIMIT: '70',
        CPU_CHECK_INTERVAL_MS: '500',
        CPU_HIGH_READINGS: '2',
        CPU_STARTUP_DELAY_MS: '500',
      },
    });

    let output = '';
    let timer;
    const finish = () => {
      clearTimeout(timer);
      proc.kill('SIGTERM');
      proc.once('exit', () => resolve(output));
    };

    proc.stdout.on('data', (chunk) => {
      output += chunk;
      if (done(output)) finish();
    });
    timer = setTimeout(finish, timeout);
  });

describe('CPU monitor', () => {
  it('restarts the server when CPU goes above the limit', async () => {
    const output = await runMonitor(
      path.join(__dirname, '../fixtures/cpuHeavyServer.js'),
      (out) => (out.match(/server started/g) || []).length >= 2,
      15000
    );

    expect(output).toMatch(/CPU above 70%, restarting server/);
    expect((output.match(/server started/g) || []).length).toBeGreaterThanOrEqual(2);
  }, 20000);

  it('does not restart an idle server', async () => {
    const output = await runMonitor(path.join(__dirname, '../fixtures/idleServer.js'), () => false, 3000);

    expect(output).not.toMatch(/restarting server/);
    expect((output.match(/server started/g) || []).length).toBe(1);
  }, 10000);
});
