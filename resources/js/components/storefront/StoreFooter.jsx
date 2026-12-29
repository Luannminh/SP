import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import StoreBrand from './StoreBrand';
import Icon from '../Icon';
import { companyAddress, contact, topics } from './FooterInfo';

export default function StoreFooter({ onHome }) {
    const [topic, setTopic] = useState(null);
    const dialog = useRef(null);

    useLayoutEffect(() => {
        if (topic) dialog.current.showModal();
    }, [topic]);

    function topicButton(item) {
        return (
            <li>
                <button type="button" aria-haspopup="dialog" onClick={() => setTopic(item)}>{item.title}</button>
            </li>
        );
    }

    return (
        <>
            <footer className="dt-footer" id="lien-he">
                <div className="dt-shell">
                    <div className="dt-footer__grid">
                        <div>
                            <StoreBrand onHome={onHome} />
                            <address><strong>Công ty Cổ phần DT FOOD</strong><br />{companyAddress}</address>
                        </div>
                        <div>
                            <h2>Về chúng tôi</h2>
                            <ul>
                                {topicButton(topics.about)}
                                <li><Link to="/san-pham">Sản phẩm</Link></li>
                                {topicButton(topics.news)}
                                {topicButton(topics.contact)}
                            </ul>
                        </div>
                        <div>
                            <h2>Hỗ trợ khách hàng</h2>
                            <ul>
                                <li><Link to="/tra-cuu-don">Tra cứu đơn hàng</Link></li>
                                {topicButton(topics.returns)}
                                {topicButton(topics.payment)}
                                {topicButton(topics.shipping)}
                                {topicButton(topics.faq)}
                            </ul>
                        </div>
                        <div>
                            <h2>Theo dõi chúng tôi</h2>
                            <ul className="dt-footer__channels">
                                <li><Icon name="chat" />{contact.zalo}</li>
                                <li><Icon name="telephone" />{contact.phone}</li>
                                <li><Icon name="envelope" />{contact.email}</li>
                            </ul>
                        </div>
                    </div>
                    <p className="dt-footer__copyright">© DT GROUP. Bảo lưu mọi quyền.</p>
                </div>
            </footer>

            {topic && <dialog className="dt-dialog dt-footer-info" ref={dialog} aria-labelledby="dt-footer-title" onClose={() => setTopic(null)}>
                <div className="dt-dialog__heading">
                    <h2 id="dt-footer-title">{topic.title}</h2>
                    <form method="dialog">
                        <button className="dt-dialog__close" type="submit" aria-label="Đóng"><Icon name="x" /></button>
                    </form>
                </div>
                <div className="dt-footer-info__body">{topic.body}</div>
            </dialog>}
        </>
    );
}
