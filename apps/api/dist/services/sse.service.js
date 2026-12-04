"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sseHub = void 0;
class SseHub {
    clients = new Map();
    addClient(client) {
        this.clients.set(client.id, client);
        this.sendRaw(client.reply, 'connected', {
            connected: true,
            timestamp: new Date().toISOString()
        });
    }
    removeClient(id) {
        this.clients.delete(id);
    }
    broadcast(payload) {
        for (const [id, client] of this.clients.entries()) {
            const shouldSend = (client.role === 'ADMIN') ||
                (client.userId && payload.ownerId && client.userId === payload.ownerId) ||
                (client.publicTrackingCode &&
                    payload.trackingCode === client.publicTrackingCode &&
                    payload.publicTrackingEnabled !== false) ||
                payload.type === 'SETTINGS_UPDATED';
            if (!shouldSend)
                continue;
            try {
                this.sendRaw(client.reply, payload.type, payload);
            }
            catch {
                this.clients.delete(id);
            }
        }
    }
    sendRaw(reply, event, data) {
        reply.raw.write(`event: ${event}\n`);
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
    }
}
exports.sseHub = new SseHub();
