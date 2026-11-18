import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

const echo = new Echo({
    broadcaster: 'pusher',
    key: import.meta.env.VITE_PUSHER_APP_KEY || 'app-key',
    wsHost: import.meta.env.VITE_PUSHER_HOST || 'localhost',
    wsPort: import.meta.env.VITE_PUSHER_PORT || 6001,
    forceTLS: false,
    disableStats: true,
    enabledTransports: ['ws', 'wss'],
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'mt1',
    // حقن الـ Token يدوياً لكل قنوات البث الخاصة
    authorizer: (channel, options) => {
        return {
            authorize: (socketId, callback) => {
                const token = localStorage.getItem('token');

                fetch('/broadcasting/auth', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': token ? `Bearer ${token}` : ''
                    },
                    body: JSON.stringify({
                        socket_id: socketId,
                        channel_name: channel.name
                    })
                })
                .then(async response => {
                    const data = await response.json();
                    if (response.ok) {
                        callback(false, data);
                    } else {
                        callback(true, data);
                    }
                })
                .catch(error => {
                    callback(true, error);
                    console.error('Broadcast Auth Error:', error);
                });
            }
        };
    },
});

// للتشخيص فقط (احذفها لاحقاً)
echo.connector.pusher.connection.bind('state_change', (s) => console.log('WS state:', s.previous, '→', s.current));
echo.connector.pusher.connection.bind('error', (e) => console.error('WS error:', e));

export default echo;