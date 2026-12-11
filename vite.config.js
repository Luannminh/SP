import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import { devApiPlugin } from './vite.dev-api.js';

export default defineConfig({
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.jsx',
            ],
            refresh: true,
        }),
        react(),
        // Dev-only: API /api/san-pham đọc từ database SQLite
        // (database/dt_food_dev.sqlite) + phục vụ trang SPA độc lập.
        // Khi chạy cùng `php artisan serve`, trình duyệt gọi thẳng Laravel
        // nên plugin này không áp dụng.
        devApiPlugin(),
    ],
    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: false,
        allowedHosts: true,
    },
});
