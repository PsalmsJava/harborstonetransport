import type { FastifyReply } from 'fastify';

export interface SseClient {
  id: string;
  reply: FastifyReply;
  userId?: string;
  role?: 'OWNER' | 'ADMIN';
  publicTrackingCode?: string;
}

export interface DispatchEventPayload {
  type:
    | 'ORDER_CREATED'
    | 'ORDER_APPROVED'
    | 'ORDER_REJECTED'
    | 'PACKAGE_UPDATED'
    | 'PUBLIC_VISIBILITY_CHANGED'
    | 'SETTINGS_UPDATED';
  trackingCode?: string;
  orderNumber?: string;
  ownerId?: string;
  status?: string;
  city?: string;
  publicTrackingEnabled?: boolean;
  timestamp: string;
}

class SseHub {
  private clients = new Map<string, SseClient>();

  addClient(client: SseClient): void {
    this.clients.set(client.id, client);
    this.sendRaw(client.reply, 'connected', {
      connected: true,
      timestamp: new Date().toISOString()
    });
  }

  removeClient(id: string): void {
    this.clients.delete(id);
  }

  broadcast(payload: DispatchEventPayload): void {
    for (const [id, client] of this.clients.entries()) {
      const shouldSend =
        (client.role === 'ADMIN') ||
        (client.userId && payload.ownerId && client.userId === payload.ownerId) ||
        (client.publicTrackingCode &&
          payload.trackingCode === client.publicTrackingCode &&
          payload.publicTrackingEnabled !== false) ||
        payload.type === 'SETTINGS_UPDATED';

      if (!shouldSend) continue;

      try {
        this.sendRaw(client.reply, payload.type, payload);
      } catch {
        this.clients.delete(id);
      }
    }
  }

  private sendRaw(reply: FastifyReply, event: string, data: unknown): void {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  }
}

export const sseHub = new SseHub();
