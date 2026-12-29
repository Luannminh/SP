export const companyAddress = 'Thôn Đắc Lộc, phường Bắc Nha Trang, tỉnh Khánh Hòa, Việt Nam';

function ExternalLink({ href, children }) {
    return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export const contact = {
    zalo: <ExternalLink href="https://zalo.me/1551304423954723698">Theo dõi DT trên Zalo</ExternalLink>,
    chat: <ExternalLink href="https://zalo.me/0833416868">nhắn tin qua Zalo</ExternalLink>,
    phone: <a href="tel:0833416868">0833 416 868</a>,
    complaints: <a href="tel:0847236868">0847 236 868</a>,
    email: <a href="mailto:info@dtrade.vn">info@dtrade.vn</a>,
};

export const topics = {
    about: {
        title: 'Giới thiệu',
        body: <>
            <p>Siêu thị DT là cửa hàng trực tuyến của Công ty Cổ phần DT FOOD tại Khánh Hòa. Bạn có thể tìm mua yến sào, rong nho và hộp quà từ các thương hiệu DTNEST, KHANEST, OKINAWA, DTFOOD và KHASEA.</p>
            <h3>Thông tin doanh nghiệp</h3>
            <p>Công ty Cổ phần DT FOOD có mã số doanh nghiệp 4201794039 do Phòng Quản lý doanh nghiệp thuộc Sở Tài chính tỉnh Khánh Hòa cấp.</p>
            <p>{companyAddress}</p>
            <ExternalLink href="https://sieuthidt.com/thong-tin-doanh-nghiep">Xem hồ sơ doanh nghiệp</ExternalLink>
        </>,
    },
    news: {
        title: 'Tin tức',
        body: <>
            <h3>Ưu đãi tại Siêu thị DT</h3>
            <p>Kiểm tra sản phẩm đang giảm giá theo thương hiệu hoặc khoảng giá trên trang khuyến mãi của DT.</p>
            <ExternalLink href="https://sieuthidt.com/khuyen-mai">Xem chương trình khuyến mãi</ExternalLink>
            <h3>Catalogue DT Group</h3>
            <p>Tìm hiểu các dòng sản phẩm của DT trong catalogue trực tuyến.</p>
            <ExternalLink href="https://sieuthidt.com/brochure">Mở catalogue sản phẩm</ExternalLink>
        </>,
    },
    contact: {
        title: 'Liên hệ',
        body: <>
            <h3>Tư vấn mua hàng và hỗ trợ đơn hàng</h3>
            <p>Gọi {contact.phone} hoặc {contact.chat}.</p>
            <p>Gửi email đến {contact.email}.</p>
            <h3>Góp ý và khiếu nại</h3>
            <p>Gọi {contact.complaints}. DT giải quyết khiếu nại trong tối đa 3 ngày làm việc kể từ khi tiếp nhận. Nếu có sự kiện bất khả kháng, hai bên sẽ cùng thỏa thuận cách giải quyết.</p>
            <h3>Công ty Cổ phần DT FOOD</h3>
            <p>{companyAddress}</p>
            <ExternalLink href="https://sieuthidt.com/chinh-sach-khieu-nai">Xem chính sách khiếu nại</ExternalLink>
        </>,
    },
    returns: {
        title: 'Chính sách đổi trả',
        body: <>
            <h3>Khi nhận hàng</h3>
            <p>Kiểm tra hàng ngay khi nhận. Bạn có thể yêu cầu đổi hoặc trả nếu hàng sai loại, sai mẫu, thiếu số lượng, thiếu bộ, bao bì rách, bong tróc hoặc sản phẩm bị vỡ. Vui lòng cung cấp chứng từ liên quan để DT đối chiếu.</p>
            <h3>Thời hạn thông báo và gửi trả</h3>
            <p>Nếu thiếu phụ kiện, quà tặng hoặc sản phẩm bị vỡ, hãy báo cho DT qua {contact.phone} trong vòng <strong>48 giờ</strong> từ khi nhận hàng.</p>
            <p>Trong vòng <strong>14 ngày</strong> từ khi nhận hàng, bạn có thể mang sản phẩm đến văn phòng, cửa hàng DT hoặc gửi trả qua bưu điện.</p>
            <h3>Đổi hàng và hoàn tiền</h3>
            <p>DT đổi đúng sản phẩm đã đặt nếu giao sai, giao thiếu hoặc hàng không đạt cam kết. Nếu hết hàng, DT chỉ đổi sang sản phẩm có giá trị tương đương khi bạn đồng ý.</p>
            <p>Nếu bạn không còn nhu cầu do hàng bị lỗi hoặc không đồng ý với sản phẩm thay thế, DT hoàn tiền bằng chuyển khoản hoặc theo thỏa thuận trong vòng <strong>7 ngày làm việc</strong> từ khi nhận yêu cầu.</p>
            <ExternalLink href="https://sieuthidt.com/chinh-sach-doi-tra">Xem đầy đủ chính sách đổi trả và hoàn tiền</ExternalLink>
        </>,
    },
    payment: {
        title: 'Phương thức thanh toán',
        body: <>
            <h3>Thanh toán khi nhận hàng (COD)</h3>
            <p>Bạn có thể kiểm tra hàng tại nhà trước khi trả tiền mặt cho nhân viên giao hàng.</p>
            <h3>Chuyển khoản trước</h3>
            <p>Nếu đơn hàng hỗ trợ payOS, chọn chuyển khoản QR khi đặt hàng và quét mã trên trang thanh toán của đơn. DT xác nhận thanh toán trước khi giao hàng.</p>
            <h3>Thanh toán tại cửa hàng</h3>
            <p>Khi mua trực tiếp, bạn có thể trả tiền mặt tại điểm bán của DT. Với đơn hàng bán sỉ, hãy gọi {contact.phone} để thỏa thuận giá và cách thanh toán theo hợp đồng.</p>
            <ExternalLink href="https://sieuthidt.com/chinh-sach-thanh-toan">Xem chính sách thanh toán của DT</ExternalLink>
        </>,
    },
    shipping: {
        title: 'Vận chuyển',
        body: <>
            <h3>Nhận tại cửa hàng hoặc giao tận nơi</h3>
            <p>Bạn có thể mua trực tiếp tại điểm bán của DT hoặc đặt giao hàng. DT thường xử lý đơn trong vòng <strong>24 giờ</strong>. Thời gian giao dự kiến là <strong>3–5 ngày</strong> kể từ khi chốt đơn hoặc theo lịch đã thỏa thuận.</p>
            <h3>Phí vận chuyển</h3>
            <p>Cước phí phụ thuộc vào địa chỉ nhận, khối lượng đơn và bảng giá của đơn vị vận chuyển. DT thông báo phí khi xác nhận đơn. Với đơn sỉ, phí có thể tính theo hợp đồng.</p>
            <h3>Giao chậm hoặc hàng bị hư hỏng</h3>
            <p>Nếu giao chậm, DT sẽ thông báo để bạn chọn chờ tiếp hoặc hủy đơn. Nếu hàng hư hỏng khi vận chuyển, bạn có thể từ chối nhận và yêu cầu đổi trả. DT sẽ trực tiếp giải quyết với đơn vị vận chuyển.</p>
            <ExternalLink href="https://sieuthidt.com/chinh-sach-van-chuyen-giao-nhan">Xem chính sách vận chuyển và giao nhận</ExternalLink>
        </>,
    },
    faq: {
        title: 'Câu hỏi thường gặp (FAQ)',
        body: <>
            <details>
                <summary>Làm sao để tra cứu đơn hàng?</summary>
                <p>Chọn “Tra cứu đơn hàng” ở cuối trang, nhập số điện thoại hoặc mã đơn hàng. Khi được yêu cầu, nhập mã OTP gửi đến số điện thoại đặt hàng.</p>
            </details>
            <details>
                <summary>Tôi có thể xem hàng trước khi trả tiền không?</summary>
                <p>Có. Khi chọn COD, bạn được kiểm tra hàng trước khi thanh toán cho nhân viên giao hàng.</p>
            </details>
            <details>
                <summary>Tôi cần làm gì nếu sản phẩm bị vỡ?</summary>
                <p>Bạn có thể từ chối nhận hàng ngay khi giao. Nếu đã nhận, hãy báo cho DT qua {contact.phone} trong vòng 48 giờ và giữ lại chứng từ để đối chiếu.</p>
            </details>
            <details>
                <summary>Tôi muốn mua sỉ thì liên hệ ở đâu?</summary>
                <p>Gọi {contact.phone} để trao đổi về giá, vận chuyển và điều khoản thanh toán theo hợp đồng.</p>
            </details>
        </>,
    },
};
