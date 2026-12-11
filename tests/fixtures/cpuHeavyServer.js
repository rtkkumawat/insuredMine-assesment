// fake server for the monitor test: starts using CPU after a short delay
setTimeout(() => {
  const spin = () => {
    const end = Date.now() + 200;
    while (Date.now() < end);
    setImmediate(spin);
  };
  spin();
}, 500);

process.on('SIGTERM', () => process.exit(0));
setInterval(() => {}, 1000);
