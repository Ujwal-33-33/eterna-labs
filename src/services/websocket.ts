import type { WebSocket } from 'ws';

interface SocketStream {
    socket: WebSocket;
    [key: string]: any;
}

class WebSocketService {
    private clients: Map<string, SocketStream> = new Map();

    addClient(orderId: string, ws: SocketStream) {
        this.clients.set(orderId, ws);

        ws.socket.on('close', () => {
            this.clients.delete(orderId);
        });
    }

    notifyOrderStatus(orderId: string, status: string, data?: any) {
        const ws = this.clients.get(orderId);
        if (ws && ws.socket.readyState === ws.socket.OPEN) {
            ws.socket.send(JSON.stringify({ orderId, status, ...data }));
        }
    }

    // deleteClient(orderId:string,ws:WebSocket){
    //     this.clients.delete(orderId);

    // }
}

export const webSocketService = new WebSocketService();
