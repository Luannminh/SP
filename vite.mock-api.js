import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mockProducts } from './resources/js/data/mockProducts.js';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SOURCE_HEADER = 'x-dt-data-source';

// laravel-vite-plugin đặt publicDir = false (Laravel tự phục vụ public/),
// nên khi chạy vite dev độc lập mình phục vụ file tĩnh từ public/ tại đây.
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.pdf': 'application/pdf',
};

function servePublicFile(url, res) {
    let pathname;

    try {
        pathname = decodeURIComponent(url);
    } catch {
        return false;
    }

    const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));

    if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
        return false;
    }

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        return false;
    }

    const extension = path.extname(filePath).toLowerCase();

    res.statusCode = 200;
    res.setHeader(
        'Content-Type',
        MIME_TYPES[extension] || 'application/octet-stream',
    );
    res.end(fs.readFileSync(filePath));

    return true;
}

function sendJson(res, status, body) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(SOURCE_HEADER, 'demo');
    res.end(JSON.stringify(body));
}

function toListItem(product) {
    return {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: product.stock,
        image_url: product.image,
    };
}

function toDetail(product) {
    return {
        id: product.id,
        name: product.name,
        price: product.price,
        description: product.description,
        image_url: product.image,
        images: product.image
            ? [{ url: product.image, alt: product.name }]
            : [],
        variants: [
            {
                id: product.id,
                name: product.name,
                unit: product.spec,
                price: product.price,
                stock: product.stock,
            },
        ],
    };
}

/**
 * Trang SPA (index.html ở thư mục gốc) được phục vụ cho các đường dẫn
 * không phải asset tĩnh: "/", "/san-pham", "/san-pham/1", "/gio-hang"...
 * (laravel-vite-plugin chặn "/index.html" nên mình phục vụ trước middleware
 * nội bộ của Vite).
 */
function shouldServeAppHtml(rawUrl) {
    const url = (rawUrl || '/').split('?')[0];

    if (url === '/' || url === '/index.html') {
        return true;
    }

    const assetPrefixes = [
        '/@',
        '/node_modules/',
        '/resources/',
        '/images/',
        '/public/',
        '/build/',
        '/api/',
        '/favicon',
    ];

    if (assetPrefixes.some((prefix) => url.startsWith(prefix))) {
        return false;
    }

    const lastSegment = url.split('/').filter(Boolean).pop() || '';

    // Có đuôi file (.css, .js, .jpg...) => để Vite xử lý.
    return !lastSegment.includes('.');
}

/**
 * Plugin dev-only (chỉ chạy khi `npm run dev`):
 * 1. Mô phỏng API /api/san-pham bằng dữ liệu mẫu.
 * 2. Phục vụ index.html cho các route SPA để xem trước độc lập,
 *    không cần chạy Laravel.
 *
 * Kran chạy cùng `php artisan serve`, trình duyệt gọi thẳng Laravel
 * cho cả trang lẫn API nên plugin này không can thiệp.
 */
export function mockApiPlugin() {
    return {
        name: 'dt-food-dev-server',
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if (req.method !== 'GET') {
                    return next();
                }

                const url = (req.url || '').split('?')[0];

                // ---- 1. API mẫu ----
                if (url === '/api/san-pham' || url === '/api/san-pham/') {
                    return sendJson(res, 200, mockProducts.map(toListItem));
                }

                const detailMatch = url.match(/^\/api\/san-pham\/(\d+)$/);

                if (detailMatch) {
                    const product = mockProducts.find(
                        (item) => item.id === Number(detailMatch[1]),
                    );

                    if (!product) {
                        return sendJson(res, 404, {
                            message: 'Không tìm thấy sản phẩm.',
                        });
                    }

                    return sendJson(res, 200, toDetail(product));
                }

                // ---- 2. File tĩnh trong public/ (ảnh, favicon...) ----
                const lastSegment = url.split('/').filter(Boolean).pop() || '';

                if (lastSegment.includes('.') && servePublicFile(url, res)) {
                    return undefined;
                }

                // ---- 3. Trang SPA ----
                if (!shouldServeAppHtml(req.url)) {
                    return next();
                }

                const html = fs.readFileSync(
                    path.join(ROOT_DIR, 'index.html'),
                    'utf8',
                );

                return server
                    .transformIndexHtml(req.url, html)
                    .then((transformed) => {
                        res.statusCode = 200;
                        res.setHeader('Content-Type', 'text/html; charset=utf-8');
                        res.end(transformed);
                    })
                    .catch(next);
            });
        },
    };
}
