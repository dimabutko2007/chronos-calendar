import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      return undefined;
    }

    const client = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    client.on('reminder:due', (payload) => {
      const msg = `Reminder: "${payload.title}" (${payload.category}) starts soon!`;
      addToast(msg, 'reminder', 8000);
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Chronos Expedition Reminder', {
            body: msg,
            icon: '/favicon-96x96.png',
          });
        } catch {
          // ignore browser notification restrictions
        }
      }
    });

    setSocket(client);

    return () => {
      client.disconnect();
    };
  }, [isAuthenticated, token, addToast]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
