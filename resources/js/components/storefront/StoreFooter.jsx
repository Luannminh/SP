import { Link } from 'react-router-dom';
import StoreBrand from './StoreBrand';
import Icon from '../Icon';

const aboutLinks = ['Giới thiệu', 'Sản phẩm', 'Tin tức', 'Liên hệ'];
const supportLinks = ['Chính sách đổi trả', 'Phương thức thanh toán', 'Vận chuyển', 'FAQ'];

export default function StoreFooter({ onHome, onShop, onInfo }) {
    return (
        <footer className="dt-footer" id="lien-he">
            <div className="dt-shell">
                <div className="dt-footer__grid">
                    <div><StoreBrand onHome={onHome} /></div>
                    <div>
                        <h2>Về chúng tôi</h2>
                        <ul>{aboutLinks.map(label => (
                            <li key={label}><button type="button" onClick={label === 'Sản phẩm' ? onShop : () => onInfo(label)}>{label}</button></li>
                        ))}</ul>
                    </div>
                    <div>
                        <h2>Hỗ trợ khách hàng</h2>
                        <ul>
                            <li><Link to="/tra-cuu-don">Tra cứu đơn hàng</Link></li>
                            {supportLinks.map(label => (
                                <li key={label}><button type="button" onClick={() => onInfo(label)}>{label}</button></li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h2>Theo dõi chúng tôi</h2>
                        <div className="dt-footer__social">
                            <button type="button" aria-label="Facebook" onClick={() => onInfo('Facebook')}><Icon name="facebook" /></button>
                            <button type="button" aria-label="YouTube" onClick={() => onInfo('YouTube')}><Icon name="youtube" /></button>
                            <button type="button" aria-label="Instagram" onClick={() => onInfo('Instagram')}><Icon name="instagram" /></button>
                        </div>
                        <form className="dt-footer__form" onSubmit={event => {
                            event.preventDefault();
                            onInfo('Đăng ký nhận tin');
                        }}>
                            <label htmlFor="dt-email" className="visually-hidden">Email nhận tin</label>
                            <input type="email" id="dt-email" placeholder="Nhập email của bạn" required />
                            <button className="dt-button" type="submit" aria-label="Đăng ký nhận tin"><Icon name="arrowRight" /></button>
                        </form>
                    </div>
                </div>
                <p className="dt-footer__copyright">© DT GROUP. Bảo lưu mọi quyền.</p>
            </div>
        </footer>
    );
}
