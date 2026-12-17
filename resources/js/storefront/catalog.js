export const promotions = [
    {
        title: 'Chè tổ yến rong nho Premium',
        image: '/image/background/banner_01.png',
        imageAlt: 'Chè tổ yến rong nho Premium DTNEST, cho sức khỏe vững vàng',
        artwork: true,
        category: '',
    },
    {
        title: 'Quà tặng cao cấp',
        description: 'Khám phá các hộp quà yến DTNEST.',
        image: '/image/storefront/hop-qua-che-yen.jpg',
        imageAlt: 'Hộp quà chè yến DTNEST',
        category: 'che-yen',
    },
];

export function normalize(text = '') {
    return text.toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/đ/g, 'd')
        .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
        .trim()
        .replace(/\s+/g, ' ');
}

export function productUrl(slug) {
    return '/san-pham/' + encodeURIComponent(slug);
}

export function productCategories(products) {
    const categories = new Map();
    for (const product of products) {
        const category = product.category;
        if (category && !categories.get(category.slug)?.image) {
            const imagePreview = category.image_url ? category.image_preview_url : product.image_preview_url;
            categories.set(category.slug, {
                ...category,
                image: imagePreview || category.image_url || product.image_url,
                imagePreview: Boolean(imagePreview),
            });
        }
    }

    return [...categories.values()].sort((first, second) => first.position - second.position);
}

export function featuredProducts(products) {
    return products
        .filter(product => product.sold_quantity > 0)
        .sort((first, second) => second.sold_quantity - first.sold_quantity)
        .slice(0, 4);
}

export function catalogUrl(category = '', query = '') {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (query.trim()) params.set('q', query.trim());
    return params.size ? '/san-pham?' + params.toString() : '/san-pham';
}

const priceFormat = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function formatPrice(value) {
    return value == null ? 'Đang cập nhật giá' : priceFormat.format(Number(value));
}
