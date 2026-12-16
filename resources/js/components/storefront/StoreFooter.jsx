import StoreBrand from './StoreBrand';
import Icon from '../Icon';

const aboutLinks = ['Giới thiệu', 'Sản phẩm', 'Tin tức', 'Liên hệ'];
const supportLinks = ['Chính sách đổi trả', 'Phương thức thanh toán', 'Vận chuyển', 'FAQ'];

export default function StoreFooter({ isHome, onHome, onShop, onInfo }) {
    return (
        <footer className={`dt-footer${isHome ? ' tg-footer' : ''}`} id="lien-he">
            <div className="dt-shell">
                {isHome ? <>
                    <div className="tg-footer__grid">
                        <section className="tg-footer__brand"><StoreBrand onHome={onHome} /><p>Tinh tuyển yến sào Khánh Hòa, trân trọng sức khỏe và gìn giữ giá trị thủ công Việt.</p><span className="tg-footer__cert">✦ NGUỒN GỐC MINH BẠCH&nbsp; · &nbsp;CHẤT LƯỢNG TẬN TÂM</span></section>
                        <section><h2>Danh mục sản phẩm</h2><ul>{[['Yến tinh chế', 'yen-tinh-che'], ['Yến thô', 'yen-tho'], ['Yến chưng sẵn', 'yen-chung'], ['Quà biếu cao cấp', 'qua-bieu']].map(([label, slug]) => <li key={slug}><button type="button" onClick={() => onShop(slug)}>{label}</button></li>)}</ul></section>
                        <section><h2>Hỗ trợ khách hàng</h2><ul>{supportLinks.map(label => <li key={label}><button type="button" onClick={() => onInfo(label)}>{label}</button></li>)}</ul></section>
                        <section className="tg-footer__contact"><h2>Kết nối với chúng tôi</h2><p>Khánh Hòa, Việt Nam</p><a href="tel:1900636688">1900 636 688</a><a href="mailto:hello@truonggiayen.vn">hello@truonggiayen.vn</a><form onSubmit={event => { event.preventDefault(); onInfo('Đăng ký nhận tin'); }}><label htmlFor="tg-newsletter">Nhận tin ưu đãi & cẩm nang</label><div><input id="tg-newsletter" type="email" placeholder="Email của bạn" required /><button type="submit" aria-label="Đăng ký nhận tin"><Icon name="arrowRight" /></button></div></form></section>
                    </div>
                    <p className="dt-footer__copyright">© Trương Gia Yến. Bảo lưu mọi quyền.</p>
                </> : <>
                    <div className="dt-footer__grid">
                        <div><StoreBrand onHome={onHome} /></div>
                        <div><h2>Về chúng tôi</h2><ul>{aboutLinks.map(label => <li key={label}><button type="button" onClick={label === 'Sản phẩm' ? onShop : () => onInfo(label)}>{label}</button></li>)}</ul></div>
                        <div><h2>Hỗ trợ khách hàng</h2><ul>{supportLinks.map(label => <li key={label}><button type="button" onClick={() => onInfo(label)}>{label}</button></li>)}</ul></div>
                        <div><h2>Theo dõi chúng tôi</h2><div className="dt-footer__social"><button type="button" aria-label="Facebook" onClick={() => onInfo('Facebook')}>f</button><button type="button" aria-label="YouTube" onClick={() => onInfo('YouTube')}>▶</button><button type="button" aria-label="Instagram" onClick={() => onInfo('Instagram')}><Icon name="instagram" /></button></div><form className="dt-footer__form" onSubmit={event => { event.preventDefault(); onInfo('Đăng ký nhận tin'); }}><label htmlFor="dt-email" className="visually-hidden">Email nhận tin</label><input type="email" id="dt-email" placeholder="Nhập email của bạn" required /><button className="dt-button" type="submit" aria-label="Đăng ký nhận tin"><Icon name="arrowRight" /></button></form></div>
                    </div>
                    <p className="dt-footer__copyright">© Trương Gia Yến. Bảo lưu mọi quyền.</p>
                </>}
            </div>
        </footer>
    );
}
