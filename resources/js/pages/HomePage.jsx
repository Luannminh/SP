import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard, { ProductCardPlaceholder } from '../components/products/ProductCard';
import HeroBanner from '../components/storefront/HeroBanner';
import { catalogUrl, featuredProducts, normalize } from '../storefront/catalog';

const familySolutions = [
    { title: 'Cho những mầm non đang lớn', copy: 'Yến chưng trẻ em bổ sung Canxi, Taurine & Lysine, sữa yến, thạch rong nho và nước trái cây Yến sào Rong nho Baby Joy 5 vị — vui miệng, đủ dưỡng chất phát triển.', image: '/image/storefront/milk-nest.jpg', icon: 'person', category: ['yen-chung', 'tre-em'] },
    { title: 'Cho người trẻ & bố mẹ bận rộn', copy: 'Rong nho tách nước Okinawa, Khasea giòn tan cùng chè yến rong nho dịu ngọt — năng lượng xanh cho nhịp sống bận rộn.', image: '/image/storefront/che-yen-rong-nho.jpg', icon: 'layers', category: ['rong-nho', 'che-yen'] },
    { title: 'Cho ông bà & người cần phục hồi', copy: 'Yến chưng không đường, đông trùng hạ thảo, tứ vị, nhân sâm và yến tươi — thay lời hiếu kính mỗi ngày.', image: '/image/storefront/yen-dong-trung.jpg', icon: 'shieldCheck', category: ['yen-chung', 'yen-tinh-che'] },
    { title: 'Quà tri ân & đối tác doanh nghiệp', copy: 'Hộp quà yến sào, hộp chè yến cao cấp Premium thiết kế trang trọng — trao gửi lời chúc sức khỏe tinh tế.', image: '/image/storefront/gift-box.jpg', icon: 'boxSeam', category: ['qua-bieu', 'hop-qua'] },
];

const originStory = 'Có những món quà quý giá nhất không đến từ phòng thí nghiệm, mà được thiên nhiên chắt chiu qua nắng, gió và sóng biển. Ở vùng biển Khánh Hòa – nơi những vách đá đảo yến vươn mình giữa đại dương trong xanh – có hai báu vật cùng lớn lên từ một miền đất: Tổ yến thiên nhiên giàu đạm, cùng rong nho mọng nước. DT Group bắt đầu hành trình của mình bằng khát vọng mang trọn vẹn tinh hoa của cả Biển và Đảo ấy vào nhịp sống hiện đại – tiện lợi hơn, dễ thưởng thức hơn, nhưng vẫn giữ nguyên vẹn sự thuần khiết ban đầu.';
const qualityStory = 'Chúng tôi hiểu rằng, khi chọn mua thực phẩm chăm sóc sức khỏe cho con nhỏ hay cha mẹ già, điều khách hàng lo lắng nhất không phải là giá cả – mà là niềm tin. Giữa một thị trường thật giả lẫn lộn, DT Group chọn con đường bền vững: Minh bạch bằng tiêu chuẩn quốc tế. Từng hũ yến chưng, chén chè yến hay gói rong nho tách nước đều được sản xuất khép kín, tiệt trùng hiện đại, mang theo mã vạch truy xuất rõ ràng và hàm lượng thành phần trung thực.';

function ExpandableStoryText({ id, label, text, action }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <>
            <p id={id} className={`dt-story-text${expanded ? '' : ' is-collapsed'}`}>{text}</p>
            <div className="dt-story-actions">
                <button
                    type="button"
                    className="dt-story-toggle"
                    aria-expanded={expanded}
                    aria-controls={id}
                    aria-label={`${expanded ? 'Thu gọn' : 'Đọc thêm'} ${label}`}
                    onClick={() => setExpanded(current => !current)}
                >
                    {expanded ? 'Thu gọn' : 'Đọc thêm'} <Icon name={expanded ? 'chevronUp' : 'chevronDown'} />
                </button>
                {action}
            </div>
        </>
    );
}

function resolveCategory(categories, hints, fallback) {
    const match = categories.find(category => hints.some(hint => normalize(`${category.name} ${category.slug}`).includes(normalize(hint))));
    return match?.slug ?? fallback;
}

export default function HomePage({ banners, products, categories, status, onShop, onProductAction }) {
    const featured = featuredProducts(products);
    const contentRef = useRef(null);
    // Mobile family solutions behave as an accordion: only the tapped
    // group's title stays open (all groups start collapsed).
    const [openFamilyIndex, setOpenFamilyIndex] = useState(null);

    useEffect(() => {
        const elements = contentRef.current?.querySelectorAll('[data-reveal]');
        if (!elements?.length) return undefined;
        if (!('IntersectionObserver' in window)) {
            elements.forEach(element => element.classList.add('is-visible'));
            return undefined;
        }
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        }), { threshold: 0.12 });
        elements.forEach(element => observer.observe(element));
        return () => observer.disconnect();
    }, []);

    return (
        <main>
            {!banners ? <div id="khuyen-mai" className="dt-hero" aria-hidden="true" />
                : banners.length > 0 && <HeroBanner slides={banners} onShop={onShop} />}
            <div className="dt-shell dt-main" ref={contentRef}>
                <section className="dt-section" id="san-pham" aria-labelledby="dt-products-title">
                    <div className="dt-section__heading">
                        <h2 id="dt-products-title">Sản phẩm nổi bật</h2>
                        <Link className="dt-text-button" to={catalogUrl()}>Xem tất cả <Icon name="arrowRight" /></Link>
                    </div>
                    {status === 'loading' && <p className="dt-feedback" role="status">Đang tải sản phẩm…</p>}
                    {status === 'error' && <p className="dt-feedback" role="alert">Không thể tải sản phẩm nổi bật.</p>}
                    {status === 'ready' && featured.length === 0 && <p className="dt-feedback">Chưa có sản phẩm nổi bật.</p>}
                    <div className="dt-grid" aria-busy={status === 'loading'}>
                        {status === 'loading' && Array.from({ length: 4 }, (_, index) => <ProductCardPlaceholder key={index} />)}
                        {featured.map(product => <ProductCard key={product.id} product={product} showActions showBestseller onAction={(buyNow, quantity, variantId) => onProductAction(product, buyNow, quantity, variantId)} />)}
                    </div>
                </section>

                <section className="dt-family" aria-labelledby="dt-family-title" data-reveal>
                    <header className="dt-family__heading">
                        <p className="dt-brand-story__eyebrow">DINH DƯỠNG MAY ĐO</p>
                        <h2 id="dt-family-title">Chăm sóc yêu thương, cho từng thế hệ</h2>
                        <p>Chọn giải pháp phù hợp với người thân và nhịp sống của gia đình bạn.</p>
                    </header>
                    <div className="dt-family-grid">
                        {familySolutions.map((item, index) => {
                            const isOpen = openFamilyIndex === index;
                            const toggleId = `dt-family-toggle-${index}`;
                            const panelId = `dt-family-panel-${index}`;
                            return (
                                <article className="dt-family-card" key={item.title} data-open={isOpen}>
                                    <button
                                        id={toggleId}
                                        className="dt-family-card__toggle"
                                        type="button"
                                        aria-expanded={isOpen}
                                        aria-controls={panelId}
                                        onClick={() => setOpenFamilyIndex(current => current === index ? null : index)}
                                    >
                                        <span className="dt-family-card__number">0{index + 1}</span>
                                        <strong className="dt-family-card__toggle-title">{item.title}</strong>
                                        <Icon name={isOpen ? 'chevronUp' : 'chevronDown'} />
                                    </button>
                                    <div className="dt-family-card__panel" id={panelId} aria-labelledby={toggleId}>
                                        <button className="dt-family-card__open" type="button" aria-label={`Khám phá ${item.title}`}
                                            onClick={() => onShop(resolveCategory(categories, item.category, item.category[0]))}>
                                            <span className="dt-family-card__image">
                                                <img src={item.image} alt="" loading="lazy" />
                                                <span className="dt-family-card__icon"><Icon name={item.icon} /></span>
                                            </span>
                                            <span className="dt-family-card__number">0{index + 1}</span>
                                            <strong>{item.title}</strong>
                                            <span className="dt-family-card__copy">{item.copy}</span>
                                            <span className="dt-family-card__link">Khám phá <Icon name="arrowRight" /></span>
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>

                <section className="dt-brand-story" aria-labelledby="dt-brand-story-title">
                    <header className="dt-brand-story__heading" data-reveal>
                        <p className="dt-brand-story__eyebrow">DT GROUP · TINH HOA YẾN VIỆT</p>
                        <h2 id="dt-brand-story-title">Câu chuyện thương hiệu <span>&</span><br />Dinh dưỡng cho mọi thế hệ</h2>
                        <p>Từ biển đảo Khánh Hòa đến bàn ăn gia đình — gìn giữ tinh hoa, trao gửi an tâm.</p>
                    </header>
                    <article className="dt-story-row" data-reveal>
                        <div className="dt-story-row__image"><img src="/image/storefront/dt-group-khanh-hoa-origin.jpg" alt="Tổ yến thiên nhiên và rong nho tươi bên bờ biển Khánh Hòa" loading="lazy" /><span className="dt-story-row__caption">01 · KHỞI NGUỒN TỪ BIỂN ĐẢO</span></div>
                        <div className="dt-story-row__copy">
                            <p className="dt-brand-story__eyebrow">KHÁNH HÒA · XỨ SỞ ĐẢO YẾN</p>
                            <h3>Khởi nguồn từ Biển & Đảo Khánh Hòa</h3>
                            <ExpandableStoryText
                                id="dt-origin-story"
                                label="Khởi nguồn từ Biển & Đảo Khánh Hòa"
                                text={originStory}
                                action={<button type="button" className="dt-story-link" onClick={() => onShop()}>Khám phá sản phẩm <Icon name="arrowRight" /></button>}
                            />
                        </div>
                    </article>
                    <article className="dt-story-row dt-story-row--reverse" data-reveal>
                        <div className="dt-story-row__copy">
                            <p className="dt-brand-story__eyebrow">CHUẨN MỰC TRONG TỪNG SẢN PHẨM</p>
                            <h3>Chuẩn mực và Minh bạch</h3>
                            <ExpandableStoryText id="dt-quality-story" label="Chuẩn mực và Minh bạch" text={qualityStory} />
                        </div>
                        <div className="dt-story-row__image"><img src="/image/storefront/dt-group-quality-control.jpg" alt="Kiểm định chất lượng hũ yến trong môi trường chế biến sạch" loading="lazy" /><span className="dt-story-row__caption">02 · CHĂM CHÚT TỪ TÂM</span></div>
                    </article>
                </section>
            </div>
        </main>
    );
}
