import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import { mockApiPlugin } from './vite.mock-api.js';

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
        // Mô phỏng API /api/san-pham khi chạy `npm run dev` độc lập (không có Laravel).
        // Khi chạy cùng `php artisan serve`, trình duyệt gọi thẳng Laravel nên plugin này không áp dụng.
        mockApiPlugin(),
    ],
    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: false,
        allowedHosts: true,
    },
});
