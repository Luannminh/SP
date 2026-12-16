import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard, { ProductCardPlaceholder } from '../components/products/ProductCard';
import { catalogUrl, normalize } from '../storefront/catalog';
import '../../css/luxury-home.css';

const filters = [
    { id: 'all', label: 'Tất cả' },
    { id: 'tinh-che', label: 'Yến tinh chế' },
    { id: 'tho', label: 'Yến thô' },
    { id: 'chung', label: 'Yến chưng sẵn' },
    { id: 'qua', label: 'Quà biếu cao cấp' },
];

const benefits = [
    { icon: 'check', title: '100% nguyên chất', text: 'Thuần khiết từ thiên nhiên' },
    { icon: 'layers', title: 'Nhặt lông thủ công', text: 'Tỉ mỉ trong từng sợi yến' },
    { icon: 'shieldCheck', title: 'Không chất bảo quản', text: 'An tâm cho cả gia đình' },
    { icon: 'clipboardCheck', title: 'Chuẩn vệ sinh ATTP', text: 'Quy trình kiểm soát nghiêm ngặt' },
];

const testimonials = [
    { name: 'Chị Minh Anh', city: 'TP. Hồ Chí Minh', quote: 'Tổ yến sạch, sợi đều và đóng gói rất chỉn chu. Mình chọn làm quà biếu cho ba mẹ, cả nhà đều hài lòng.', product: 'Yến tinh chế cao cấp' },
    { name: 'Anh Quốc Bảo', city: 'Hà Nội', quote: 'Hương vị thanh nhẹ, tư vấn tận tâm. Hộp quà sang trọng, giao hàng cẩn thận và đúng hẹn.', product: 'Hộp quà yến chưng' },
    { name: 'Cô Thu Hà', city: 'Đà Nẵng', quote: 'Tôi thích cách thương hiệu chia sẻ rõ về nguồn gốc và cách dùng. Sẽ tiếp tục ủng hộ cho gia đình.', product: 'Yến chưng đường phèn' },
];

const journal = [
    { tag: 'CẨM NANG', title: 'Cách chưng yến giữ trọn hương vị và dưỡng chất', image: '/image/storefront/yen-duong-phen.jpg', read: '5 phút đọc' },
    { tag: 'KIẾN THỨC', title: 'Nhận biết tổ yến chất lượng từ những điều giản dị', image: '/image/storefront/yen-tho-800g.jpg', read: '4 phút đọc' },
    { tag: 'SỐNG KHỎE', title: 'Dùng yến sào thế nào để chăm sóc sức khỏe mỗi ngày?', image: '/image/storefront/che-yen-rong-nho.jpg', read: '6 phút đọc' },
];

function matchesFilter(product, filter) {
    if (filter === 'all') return true;
    const value = normalize(`${product.category?.name ?? ''} ${product.category?.slug ?? ''} ${product.name}`);
    if (filter === 'tinh-che') return value.includes('tinh che');
    if (filter === 'tho') return value.includes('yen tho') || value.includes('tho');
    if (filter === 'chung') return value.includes('yen chung') || value.includes('chung san');
    return value.includes('qua bieu') || value.includes('hop qua') || value.includes('gift');
}

export default function HomePage({ products, status, onShop, onProductAction }) {
    const [activeFilter, setActiveFilter] = useState('all');
    const featured = useMemo(() => products.filter(product => Number(product.sold_quantity) > 0)
        .sort((a, b) => Number(b.sold_quantity) - Number(a.sold_quantity)), [products]);
    const visibleProducts = featured.filter(product => matchesFilter(product, activeFilter)).slice(0, 4);

    return (
        <main className="tg-home">
            <section className="tg-hero" aria-labelledby="tg-hero-title">
                <div className="tg-hero__copy">
                    <span className="tg-eyebrow"><i /> 100% Yến sào Khánh Hòa nguyên chất</span>
                    <p className="tg-kicker">TỪ TÂM HUYẾT NGƯỜI THỢ YẾN</p>
                    <h1 id="tg-hero-title">Tinh hoa yến sào<br /><em>thượng hạng</em><br />cho sức khỏe vàng</h1>
                    <p className="tg-hero__description">Chắt lọc tinh túy từ thiên nhiên, nâng niu sức khỏe và gửi trao lời chúc an lành trong từng món quà.</p>
                    <div className="tg-hero__actions">
                        <button className="tg-button tg-button--crimson" type="button" onClick={() => onShop()}>Khám phá sản phẩm <Icon name="arrowRight" /></button>
                        <a className="tg-button tg-button--outline" href="#cau-chuyen">Câu chuyện thương hiệu</a>
                    </div>
                    <div className="tg-hero__note"><span>✦</span> Tuyển chọn và chế biến thủ công tại Khánh Hòa</div>
                </div>
                <div className="tg-hero__visual">
                    <img src="/image/storefront/truong-gia-yen-hero.jpg" alt="Tổ yến tinh khiết và yến chưng trên khay gỗ" fetchPriority="high" />
                    <div className="tg-hero__seal"><span>TRƯƠNG GIA YẾN</span><strong>TINH HOA<br />YẾN VIỆT</strong><small>PURE · NATURAL · PREMIUM</small></div>
                    <div className="tg-hero__caption"><span>01 / 03</span><span>Khởi nguồn từ sự tinh khiết</span></div>
                </div>
                <div className="tg-hero__vertical">NÂNG NIU GIÁ TRỊ THIÊN NHIÊN</div>
            </section>

            <section className="tg-quality" aria-label="Cam kết chất lượng">
                {benefits.map((item, index) => <div className="tg-quality__item" key={item.title}>
                    <span className="tg-quality__icon"><Icon name={item.icon} /></span>
                    <div><h2>{item.title}</h2><p>{item.text}</p></div>
                    {index < benefits.length - 1 && <span className="tg-quality__divider" />}
                </div>)}
            </section>

            <section className="tg-section tg-products" id="san-pham" aria-labelledby="tg-products-title">
                <div className="tg-section__heading">
                    <div><p className="tg-kicker">CHỌN LỌC TỪ TINH HOA</p><h2 id="tg-products-title">Sản phẩm <em>được yêu mến</em></h2></div>
                    <Link className="tg-link-arrow" to={catalogUrl()}>Khám phá tất cả <Icon name="arrowRight" /></Link>
                </div>
                <div className="tg-tabs" role="tablist" aria-label="Lọc danh mục sản phẩm">
                    {filters.map(filter => <button type="button" role="tab" aria-selected={activeFilter === filter.id} className={activeFilter === filter.id ? 'is-active' : ''} key={filter.id} onClick={() => setActiveFilter(filter.id)}>{filter.label}</button>)}
                </div>
                {status === 'loading' && <p className="tg-message" role="status">Đang tuyển chọn sản phẩm…</p>}
                {status === 'error' && <p className="tg-message" role="alert">Chưa thể tải sản phẩm. Vui lòng thử lại sau.</p>}
                {status === 'ready' && visibleProducts.length === 0 && <p className="tg-message">Chưa có sản phẩm trong danh mục này. <button type="button" onClick={() => setActiveFilter('all')}>Xem tất cả sản phẩm</button></p>}
                <div className="tg-product-grid" aria-busy={status === 'loading'}>
                    {status === 'loading' && Array.from({ length: 4 }, (_, index) => <ProductCardPlaceholder key={index} />)}
                    {visibleProducts.map(product => <div className="tg-product-card" key={product.id}>
                        <ProductCard product={product} showActions showBestseller quickViewLabel="Xem nhanh" onAction={(buyNow, quantity, variantId) => onProductAction(product, buyNow, quantity, variantId)} />
                    </div>)}
                </div>
            </section>

            <section className="tg-story" id="cau-chuyen" aria-labelledby="tg-story-title">
                <div className="tg-story__image"><img src="/image/storefront/truong-gia-yen-craft.jpg" alt="Đôi tay người thợ tỉ mỉ làm sạch từng sợi yến" loading="lazy" /><span>CHẠM ĐẾN GIÁ TRỊ NGUYÊN BẢN</span></div>
                <div className="tg-story__copy"><p className="tg-kicker">DI SẢN CỦA SỰ TẬN TÂM</p><h2 id="tg-story-title">Từ đôi tay người thợ<br /><em>đến món quà sức khỏe</em></h2><p>Mỗi tổ yến là kết tinh của thiên nhiên và sự kiên nhẫn. Trương Gia Yến trân trọng từng công đoạn tuyển chọn, làm sạch thủ công và chế biến để giữ lại nét tinh túy vốn có.</p><p>Chúng tôi tin rằng món quà quý giá nhất là sự an tâm — được tạo nên từ nguồn gốc minh bạch, quy trình chỉn chu và tấm lòng gửi trao.</p>
                    <div className="tg-story__metrics"><div><strong>10<span>+</span></strong><small>Năm kinh nghiệm</small></div><div><strong>100<span>%</span></strong><small>Tự nhiên tinh khiết</small></div><div><strong>50k<span>+</span></strong><small>Khách hàng tin chọn</small></div></div>
                    <a className="tg-link-arrow" href="#lien-he">Tìm hiểu câu chuyện <Icon name="arrowRight" /></a>
                </div>
            </section>

            <section className="tg-gift" id="qua-tang" aria-labelledby="tg-gift-title">
                <div className="tg-gift__ornament">✳</div><p className="tg-kicker">GỬI TRỌN TÂM Ý</p><h2 id="tg-gift-title">Món quà quý,<br /><em>thay lời chúc an khang</em></h2><p>Tuyển chọn những bộ quà yến thanh lịch cho mùa đoàn viên và những mối quan hệ trân quý.</p><button type="button" className="tg-button tg-button--gold" onClick={() => onShop('qua-bieu')}>Khám phá bộ quà tặng <Icon name="arrowRight" /></button>
                <img src="/image/storefront/gift-box.jpg" alt="Hộp quà yến cao cấp" loading="lazy" />
            </section>

            <section className="tg-testimonials" aria-labelledby="tg-testimonials-title">
                <div className="tg-section__heading tg-section__heading--center"><div><p className="tg-kicker">LỜI TÂM TÌNH TỪ KHÁCH HÀNG</p><h2 id="tg-testimonials-title">Trao gửi <em>niềm tin</em></h2></div></div>
                <div className="tg-review-grid">{testimonials.map((item, index) => <article className="tg-review" key={item.name}><div className="tg-review__stars" aria-label="5 trên 5 sao">★★★★★</div><p>“{item.quote}”</p><div className="tg-review__person"><span>{['MA', 'QB', 'TH'][index]}</span><div><strong>{item.name}</strong><small>{item.city}</small></div></div><small className="tg-review__product">Đã mua: {item.product}</small></article>)}</div>
            </section>

            <section className="tg-journal" id="cam-nang" aria-labelledby="tg-journal-title">
                <div className="tg-section__heading"><div><p className="tg-kicker">GÓC SỐNG KHỎE</p><h2 id="tg-journal-title">Cẩm nang <em>yến sào</em></h2></div><a className="tg-link-arrow" href="#cam-nang">Xem tất cả bài viết <Icon name="arrowRight" /></a></div>
                <div className="tg-journal-grid">{journal.map(item => <article className="tg-journal-card" key={item.title}><a href="#cam-nang" className="tg-journal-card__image"><img src={item.image} alt="" loading="lazy" /></a><p className="tg-journal-card__meta">{item.tag}<span>·</span>{item.read}</p><h3><a href="#cam-nang">{item.title}</a></h3><a href="#cam-nang" className="tg-link-arrow">Đọc tiếp <Icon name="arrowRight" /></a></article>)}</div>
            </section>
        </main>
    );
}
