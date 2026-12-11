import api from './api';
import { mockProducts } from '../data/mockProducts';

function mapListItem(item) {
    return {
        id: item.id,
        name: item.name,
        price: item.price,
        spec: item.spec ?? null,
        image: item.image_url ?? null,
        stock: item.quantity ?? null,
        featured: false,
        description: null,
    };
}

function mapDetail(data) {
    const variants = Array.isArray(data.variants) ? data.variants : [];
    const stocks = variants
        .map((variant) => Number(variant.stock))
        .filter((value) => Number.isFinite(value));

    return {
        id: data.id,
        name: data.name,
        price: data.price,
        description: data.description ?? null,
        spec: variants[0]?.unit ?? null,
        image: data.image_url ?? null,
        images: Array.isArray(data.images)
            ? data.images.map((image) => image.url).filter(Boolean)
            : data.image_url
              ? [data.image_url]
              : [],
        stock: stocks.length > 0 ? Math.min(...stocks) : null,
    };
}

function sourceFromHeaders(headers) {
    const raw = headers?.['x-dt-data-source'];

    // 'sqlite': database SQLite của dev server; 'demo': dữ liệu mẫu dự phòng;
    // còn lại là API Laravel thật (PostgreSQL/Supabase).
    if (raw === 'sqlite' || raw === 'demo') {
        return raw;
    }

    return 'api';
}

/**
 * Lấy danh sách sản phẩm. Ưu tiên API Laravel; khi API chưa sẵn sàng
 * (chưa chạy server, chưa có dữ liệu) thì dùng dữ liệu mẫu.
 */
export async function fetchProducts() {
    try {
        const response = await api.get('/san-pham');

        if (Array.isArray(response.data) && response.data.length > 0) {
            return {
                products: response.data.map(mapListItem),
                source: sourceFromHeaders(response.headers),
            };
        }
    } catch (error) {
        console.warn('Không gọi được /api/san-pham, dùng dữ liệu mẫu.', error?.message);
    }

    return { products: mockProducts, source: 'demo' };
}

/**
 * Lấy chi tiết một sản phẩm. Ném lỗi NOT_FOUND khi sản phẩm không tồn tại.
 */
export async function fetchProduct(productId) {
    try {
        const response = await api.get(`/san-pham/${productId}`);
        const data = response.data;

        if (data && data.id) {
            return {
                product: mapDetail(data),
                source: sourceFromHeaders(response.headers),
            };
        }
    } catch (error) {
        // API thật trả 404 => sản phẩm không tồn tại, không rơi vào dữ liệu mẫu.
        if (error?.response?.status === 404 && error?.response?.data?.message) {
            throw new Error('NOT_FOUND');
        }

        console.warn('Không gọi được chi tiết sản phẩm, dùng dữ liệu mẫu.', error?.message);
    }

    const fallback = mockProducts.find(
        (product) => product.id === Number(productId),
    );

    if (!fallback) {
        throw new Error('NOT_FOUND');
    }

    return { product: fallback, source: 'demo' };
}
