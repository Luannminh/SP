export function normalize(text = '') {
    return text.toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/đ/g, 'd')
        .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
        .trim()
        .replace(/\s+/g, ' ');
}

export function searchProducts(products, query) {
    const phrase = normalize(query);
    if (!phrase) return products;

    const terms = phrase.split(' ');
    const starts = [];
    const matches = [];
    for (const product of products) {
        const name = normalize(product.name);
        // A single letter should match “rong nho” but not “trẻ em”.
        const words = ' ' + name;
        if (!terms.every(term => term.length === 1 ? words.includes(' ' + term) : name.includes(term))) continue;
        if (name.startsWith(phrase)) starts.push(product);
        else matches.push(product);
    }
    return [...starts, ...matches];
}

export function productUrl(slug) {
    return '/san-pham/' + encodeURIComponent(slug);
}

export function variantImage(images, variant) {
    return images.find(image => image.id === variant?.image_id) ?? images[0];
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
