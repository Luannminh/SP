import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DB_PATH = path.join(ROOT_DIR, 'database', 'dt_food_dev.sqlite');
const SEED_PATH = path.join(ROOT_DIR, 'database', 'seed_data', 'products.json');
const SOURCE_HEADER = 'x-dt-data-source';

// Tắt cảnh báo experimental của node:sqlite (chỉ dùng trong dev server).
const originalEmitWarning = process.emitWarning.bind(process);
process.emitWarning = (warning, ...args) => {
    if (String(warning).includes('SQLite is an experimental feature')) {
        return;
    }

    return originalEmitWarning(warning, ...args);
};

const require = createRequire(import.meta.url);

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

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS danh_muc (
    id INTEGER PRIMARY KEY,
    id_danh_muc_cha INTEGER REFERENCES danh_muc (id),
    ten TEXT NOT NULL,
    duong_dan TEXT NOT NULL UNIQUE,
    mo_ta TEXT,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS san_pham (
    id INTEGER PRIMARY KEY,
    id_danh_muc INTEGER REFERENCES danh_muc (id),
    ten TEXT NOT NULL,
    mo_ta TEXT,
    mo_ta_ngan TEXT,
    dang_hoat_dong INTEGER NOT NULL DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS bien_the_san_pham (
    id INTEGER PRIMARY KEY,
    id_san_pham INTEGER NOT NULL REFERENCES san_pham (id) ON DELETE CASCADE,
    ma_sku TEXT NOT NULL UNIQUE,
    ten_bien_the TEXT NOT NULL,
    don_vi_tinh TEXT,
    so_luong_dong_goi INTEGER NOT NULL DEFAULT 1,
    gia_ban_le REAL NOT NULL,
    gia_khuyen_mai REAL,
    so_luong_ton INTEGER NOT NULL DEFAULT 0,
    dang_hoat_dong INTEGER NOT NULL DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS hinh_anh_san_pham (
    id INTEGER PRIMARY KEY,
    id_san_pham INTEGER NOT NULL REFERENCES san_pham (id) ON DELETE CASCADE,
    url_hinh_anh TEXT NOT NULL,
    van_ban_thay_the TEXT,
    la_anh_chinh INTEGER NOT NULL DEFAULT 0,
    thu_tu INTEGER NOT NULL DEFAULT 0,
    created_at TEXT,
    updated_at TEXT
);
`;

function slugify(text) {
    return String(text)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function seedDatabase(db) {
    const products = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));

    db.exec('BEGIN');

    try {
        db.exec(`
            DELETE FROM hinh_anh_san_pham;
            DELETE FROM bien_the_san_pham;
            DELETE FROM san_pham;
            DELETE FROM danh_muc;
        `);

        const now = new Date().toISOString();
        const insertCategory = db.prepare(
            'INSERT INTO danh_muc (id, ten, duong_dan, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        );
        const insertProduct = db.prepare(
            `INSERT INTO san_pham
                (id, id_danh_muc, ten, mo_ta, mo_ta_ngan, dang_hoat_dong, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        );
        const insertVariant = db.prepare(
            `INSERT INTO bien_the_san_pham
                (id_san_pham, ma_sku, ten_bien_the, don_vi_tinh, so_luong_dong_goi,
                 gia_ban_le, so_luong_ton, dang_hoat_dong, created_at, updated_at)
             VALUES (?, ?, ?, ?, 1, ?, ?, 1, ?, ?)`,
        );
        const insertImage = db.prepare(
            `INSERT INTO hinh_anh_san_pham
                (id_san_pham, url_hinh_anh, van_ban_thay_the, la_anh_chinh, thu_tu, created_at, updated_at)
             VALUES (?, ?, ?, 1, 0, ?, ?)`,
        );

        const categoryIds = new Map();
        let nextCategoryId = 1;

        for (const product of products) {
            const category = String(product.category ?? '').trim();

            if (category !== '' && !categoryIds.has(category)) {
                let slug = slugify(category) || `danh-muc-${nextCategoryId}`;
                const usedSlugs = new Set(categoryIds.values());
                let candidate = slug;
                let suffix = 2;

                while (usedSlugs.has(candidate)) {
                    candidate = `${slug}-${suffix}`;
                    suffix += 1;
                }

                insertCategory.run(nextCategoryId, category, candidate, now, now);
                categoryIds.set(category, nextCategoryId);
                nextCategoryId += 1;
            }

            const categoryId = categoryIds.get(category) ?? null;
            const spec = String(product.spec ?? '').trim();
            const description = String(product.description ?? '');
            const shortDescription = description.split('\n')[0] || null;

            insertProduct.run(
                product.id,
                categoryId,
                product.name,
                description,
                shortDescription,
                now,
                now,
            );

            insertVariant.run(
                product.id,
                product.sku,
                spec !== '' ? spec : 'Lẻ',
                spec !== '' ? spec : null,
                product.price,
                product.stock ?? 0,
                now,
                now,
            );

            if (product.image) {
                insertImage.run(product.id, product.image, product.name, now, now);
            }
        }

        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}

let database = null;

function getDatabase() {
    if (database) {
        return database;
    }

    const { DatabaseSync } = require('node:sqlite');

    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

    database = new DatabaseSync(DB_PATH);
    database.exec('PRAGMA foreign_keys = ON;');
    database.exec(SCHEMA_SQL);
    seedDatabase(database);

    console.log(
        `[dt-food] Đã nạp ${SEED_PATH.replace(ROOT_DIR + path.sep, '')} vào ${DB_PATH.replace(ROOT_DIR + path.sep, '')}`,
    );

    return database;
}

function sendJson(res, status, body) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(SOURCE_HEADER, 'sqlite');
    res.end(JSON.stringify(body));
}

/**
 * Danh sách sản phẩm đang bán – mirror của ProductCatalogController::index():
 * giá nhỏ nhất và tổng tồn theo biến thể, ảnh chính của mỗi sản phẩm.
 */
function listProducts(db) {
    return db
        .prepare(
            `SELECT p.id,
                    p.ten AS name,
                    v.price,
                    v.quantity,
                    (SELECT h.url_hinh_anh
                       FROM hinh_anh_san_pham h
                      WHERE h.id_san_pham = p.id
                      ORDER BY h.la_anh_chinh DESC, h.thu_tu ASC, h.id ASC
                      LIMIT 1) AS image_url
               FROM san_pham p
               LEFT JOIN (
                   SELECT id_san_pham,
                          MIN(gia_ban_le) AS price,
                          SUM(so_luong_ton) AS quantity
                     FROM bien_the_san_pham
                    WHERE dang_hoat_dong = 1
                    GROUP BY id_san_pham
               ) v ON v.id_san_pham = p.id
              WHERE p.dang_hoat_dong = 1
              ORDER BY p.id ASC`,
        )
        .all();
}

/**
 * Chi tiết sản phẩm – mirror của ProductCatalogController::show().
 */
function detailProduct(db, productId) {
    const product = db
        .prepare(
            `SELECT id, ten AS name, mo_ta, mo_ta_ngan
               FROM san_pham
              WHERE dang_hoat_dong = 1 AND id = ?`,
        )
        .get(productId);

    if (!product) {
        return null;
    }

    const images = db
        .prepare(
            `SELECT url_hinh_anh AS url, van_ban_thay_the AS alt
               FROM hinh_anh_san_pham
              WHERE id_san_pham = ?
              ORDER BY la_anh_chinh DESC, thu_tu ASC, id ASC`,
        )
        .all(productId);

    const variants = db
        .prepare(
            `SELECT id,
                    ten_bien_the AS name,
                    don_vi_tinh AS unit,
                    gia_ban_le AS price,
                    so_luong_ton AS stock
               FROM bien_the_san_pham
              WHERE id_san_pham = ? AND dang_hoat_dong = 1
              ORDER BY gia_ban_le ASC, id ASC`,
        )
        .all(productId);

    const description =
        product.mo_ta && product.mo_ta.trim() !== ''
            ? product.mo_ta
            : product.mo_ta_ngan;

    return {
        id: product.id,
        name: product.name,
        price: variants[0]?.price ?? null,
        description,
        image_url: images[0]?.url ?? null,
        images,
        variants,
    };
}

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
 * 1. Phục vụ API /api/san-pham từ database SQLite thật
 *    (database/dt_food_dev.sqlite, seed từ database/seed_data/products.json,
 *    cấu trúc bảng giống hệt migration của Laravel).
 * 2. Phục vụ index.html cho các route SPA để xem trước độc lập.
 *
 * Khi chạy cùng `php artisan serve`, trình duyệt gọi thẳng Laravel cho cả
 * trang lẫn API nên plugin này không can thiệp.
 */
export function devApiPlugin() {
    return {
        name: 'dt-food-dev-api',
        configureServer(server) {
            const db = getDatabase();

            server.middlewares.use((req, res, next) => {
                if (req.method !== 'GET') {
                    return next();
                }

                const url = (req.url || '').split('?')[0];

                // ---- 1. API đọc từ database ----
                if (url === '/api/san-pham' || url === '/api/san-pham/') {
                    return sendJson(res, 200, listProducts(db));
                }

                const detailMatch = url.match(/^\/api\/san-pham\/(\d+)$/);

                if (detailMatch) {
                    const product = detailProduct(db, Number(detailMatch[1]));

                    if (!product) {
                        return sendJson(res, 404, {
                            message: 'Không tìm thấy sản phẩm.',
                        });
                    }

                    return sendJson(res, 200, product);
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
