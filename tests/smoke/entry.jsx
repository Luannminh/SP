/**
 * Smoke test cho giao diện khách (trang chủ, danh sách, chi tiết, giỏ hàng).
 * Chạy trong jsdom với dev server đang mở (xem tests/smoke/run.mjs).
 * File này được bundle bằng esbuild rồi thực thi trong Node.
 */

import '../../resources/js/app.jsx';

const results = [];

function check(name, condition, extra = '') {
    results.push({ name, ok: Boolean(condition), extra: String(extra) });
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, { timeout = 8000, interval = 50 } = {}) {
    const startedAt = Date.now();

    for (;;) {
        try {
            const value = fn();

            if (value) {
                return value;
            }
        } catch {
            // thử lại
        }

        if (Date.now() - startedAt > timeout) {
            throw new Error(`waitFor hết thời gian: ${fn.toString().slice(0, 120)}`);
        }

        await sleep(interval);
    }
}

function setNativeInputValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
    ).set;

    setter.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
}

function navigate(path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new window.PopStateEvent('popstate'));
}

function buttonByText(text) {
    return [...document.querySelectorAll('button')].find(
        (button) => button.textContent.trim() === text,
    );
}

function listCountText() {
    return [...document.querySelectorAll('.section-subtitle')]
        .map((element) => element.textContent.trim())
        .find((text) => /^\d+ sản phẩm$/.test(text));
}

async function main() {
    // ---------- 1. Trang chủ ----------
    await waitFor(() => document.querySelector('.hero-banner'));

    check(
        'Trang chủ: có banner',
        document.body.textContent.includes('quà sức khoẻ mỗi ngày'),
    );

    await waitFor(() => document.querySelectorAll('.product-card').length >= 4);

    const featuredCount = document.querySelectorAll('.product-card').length;

    check(
        'Trang chủ: sản phẩm nổi bật hiển thị',
        featuredCount >= 4,
        `số ô = ${featuredCount}`,
    );

    const homePrices = [...document.querySelectorAll('.product-card__price')].map(
        (element) => element.textContent.trim(),
    );

    check(
        'Trang chủ: giá dạng 350.000đ',
        homePrices.length > 0 &&
            homePrices.every((text) => /^\d{1,3}(\.\d{3})+đ$/.test(text)),
        homePrices.slice(0, 3).join(', '),
    );

    check(
        'Trang chủ: dải cam kết COD',
        document.body.textContent.includes('Thanh toán COD'),
    );

    // ---------- 2. Danh sách ----------
    navigate('/san-pham');

    await waitFor(() =>
        document.querySelector('.page-title')?.textContent.includes('Tất cả sản phẩm'),
    );
    await waitFor(() => document.querySelectorAll('.product-card').length > 0);

    const perPage = document.querySelectorAll('.product-card').length;

    check(
        'Danh sách: lưới 12 ô mỗi trang',
        perPage === 12,
        `số ô = ${perPage}`,
    );

    check(
        'Danh sách: có phân trang',
        Boolean(document.querySelector('.pagination')),
    );

    check(
        'Danh sách: đọc từ database',
        document.body.textContent.includes('database SQLite'),
        document.querySelector('.demo-badge')?.textContent.trim(),
    );

    const paginationText = [...document.querySelectorAll('.pagination .page-item')]
        .map((item) => item.textContent.trim())
        .join(' ');

    check(
        'Danh sách: 43 sản phẩm chia 4 trang',
        paginationText.includes('4'),
        paginationText,
    );

    const pageTwo = [...document.querySelectorAll('.pagination .page-link')].find(
        (button) => button.textContent.trim() === '2',
    );

    pageTwo?.click();

    await waitFor(
        () =>
            document
                .querySelector('.pagination .page-item.active')
                ?.textContent.trim() === '2',
    );

    check('Danh sách: bấm sang trang 2 hoạt động', true);

    const searchInput = await waitFor(() => document.querySelector('#product-search'));
    setNativeInputValue(searchInput, 'rong nho');

    await waitFor(() => {
        const text = listCountText();
        return text && text !== '43 sản phẩm';
    });

    check(
        'Danh sách: tìm theo tên có kết quả',
        /^\d+ sản phẩm$/.test(listCountText() || '') && listCountText() !== '43 sản phẩm',
        listCountText(),
    );

    setNativeInputValue(searchInput, '');

    await waitFor(() => listCountText() === '43 sản phẩm');

    check('Danh sách: xóa từ khóa hiện lại toàn bộ', true);

    // ---------- 3. Chi tiết ----------
    navigate('/san-pham/1');

    await waitFor(() => document.querySelector('.detail-title'));

    check(
        'Chi tiết: đúng tên sản phẩm',
        document
            .querySelector('.detail-title')
            .textContent.includes('KhaNest - Yến trứng đường phèn 70ml'),
    );

    const detailPrice = document.querySelector('.detail-price')?.textContent.trim();

    check('Chi tiết: giá 37.000đ', detailPrice === '37.000đ', detailPrice);

    check(
        'Chi tiết: có mô tả (thành phần, hướng dẫn)',
        document.body.textContent.includes('Thành phần') &&
            document.body.textContent.includes('Hướng dẫn sử dụng'),
    );

    const quantityInput = await waitFor(() =>
        document.querySelector('#product-quantity'),
    );

    check(
        'Chi tiết: ô số lượng mặc định 1',
        quantityInput.value === '1',
        quantityInput.value,
    );

    check(
        'Chi tiết: có nút "Thêm vào giỏ"',
        Boolean(buttonByText('Thêm vào giỏ')),
    );

    const plusButton = document.querySelector(
        '.qty-control__btn[aria-label="Tăng số lượng"]',
    );

    plusButton?.click();

    await waitFor(() => document.querySelector('#product-quantity')?.value === '2');

    check('Chi tiết: tăng số lượng được', true);

    buttonByText('Thêm vào giỏ')?.click();

    await waitFor(() => document.querySelector('.cart-badge')?.textContent.trim() === '2');

    check('Thêm vào giỏ: badge giỏ hàng cập nhật', true);

    check(
        'Thêm vào giỏ: có thông báo xác nhận',
        document.body.textContent.includes('Đã thêm 2'),
    );

    // ---------- 4. Giỏ hàng ----------
    navigate('/gio-hang');

    await waitFor(
        () =>
            document.body.textContent.includes('Giỏ hàng') &&
            document.querySelector('.cart-item'),
    );

    const subtotal = document.querySelector('.cart-item__subtotal')?.textContent.trim();

    check('Giỏ hàng: thành tiền 74.000đ', subtotal === '74.000đ', subtotal);

    const summaryTotal = [
        ...document.querySelectorAll('.cart-summary__row--total span'),
    ].map((span) => span.textContent.trim());

    check('Giỏ hàng: tổng cộng 74.000đ', summaryTotal.includes('74.000đ'), summaryTotal.join(' | '));

    const storedCart = JSON.parse(
        window.localStorage.getItem('dt-food-cart-v1') || '[]',
    );

    check(
        'Giỏ hàng: lưu vào localStorage',
        storedCart.length === 1 && storedCart[0].quantity === 2,
        JSON.stringify(storedCart),
    );

    // ---------- 5. Trang không tồn tại ----------
    navigate('/khong-ton-tai');

    await waitFor(() => document.body.textContent.includes('Không tìm thấy trang'));

    check('Trang 404 hoạt động', true);

    return results;
}

globalThis.__SMOKE_DONE__ = main().catch((error) => {
    results.push({
        name: 'LỖI KHÔNG XÁC ĐỊNH',
        ok: false,
        extra: String(error?.stack || error),
    });

    return results;
});
