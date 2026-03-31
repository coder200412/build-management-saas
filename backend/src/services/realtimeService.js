const heartbeatMs = 25000;

class RealtimeService {
  constructor() {
    this.clients = new Map();
  }

  subscribe(userId, req, res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const client = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      res,
      heartbeat: setInterval(() => {
        res.write(': keep-alive\n\n');
      }, heartbeatMs),
    };

    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }

    this.clients.get(userId).add(client);
    this.publish(userId, {
      type: 'realtime.connected',
      payload: {
        connectedAt: new Date().toISOString(),
      },
    });

    req.on('close', () => {
      clearInterval(client.heartbeat);
      const bucket = this.clients.get(userId);

      if (!bucket) {
        return;
      }

      bucket.delete(client);

      if (bucket.size === 0) {
        this.clients.delete(userId);
      }
    });
  }

  publish(userId, event) {
    const bucket = this.clients.get(userId);

    if (!bucket || bucket.size === 0) {
      return;
    }

    const payload = JSON.stringify({
      type: event.type,
      payload: event.payload,
      sentAt: new Date().toISOString(),
    });

    bucket.forEach((client) => {
      client.res.write(`event: ${event.type}\n`);
      client.res.write(`data: ${payload}\n\n`);
    });
  }
}

module.exports = new RealtimeService();
