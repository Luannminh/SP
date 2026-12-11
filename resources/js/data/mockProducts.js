/**
 * Dữ liệu sản phẩm mẫu – lấy từ bảng giá "San_pham_DT_Food_10_26.xlsx"
 * trong Drive SP/Chi tiết.
 *
 * - Dùng khi chạy `npm run dev` độc lập (vite.mock-api.js) hoặc khi
 *   API Laravel chưa sẵn sàng (chưa có cơ sở dữ liệu).
 * - Khi API /api/san-pham hoạt động, giao diện ưu tiên dữ liệu thật.
 */

const IMAGE = {
    yen: '/images/yen.jpg',
    rongNho: '/images/rong-nho.jpg',
    che: '/images/che-yen.jpg',
    nuoc: '/images/nuoc-ep.jpg',
};

// [id, mã hàng, tên sản phẩm, danh mục, quy cách, giá bán lẻ]
const RAW_PRODUCTS = [
    [1, 'KN-YDP70', 'KhaNest - Yến trứng đường phèn 70ml', 'KhaNest - Tổ yến trứng đường phèn', '90 Hũ/Thùng', 37000],
    [2, 'KN-YDP70L6', 'KhaNest - Lốc yến trứng đường phèn (6 hũ)', 'KhaNest - Tổ yến trứng đường phèn', '16 Log/Thùng', 216000],
    [3, 'KN-YDP70HQ', 'KhaNest - Hộp quà yến trứng đường phèn (6 hũ)', 'KhaNest - Tổ yến trứng đường phèn', '8 Hộp/Thùng', 240000],
    [4, 'KN-YKT70', 'Khanest - Yến trứng dành cho trẻ em Taurine + Lysine', 'KhaNest - Yến trứng dành cho trẻ em Taurine Lysine', '90 Hũ/Thùng', 38000],
    [5, 'KN-YKT70L6', 'Khanest - Lốc yến trứng dành cho trẻ em Taurine + Lysine (6 hũ)', 'KhaNest - Yến trứng dành cho trẻ em', '16 Log/Thùng', 228000],
    [6, 'KN-YKC70', 'Khanest - Yến trứng dành cho trẻ em Canxi', 'KhaNest - Yến trứng dành cho trẻ em Canxi', '90 Hũ/Thùng', 38000],
    [7, 'KN-YKC70L6', 'Khanest - Lốc yến trứng dành cho trẻ em Canxi (6 hũ)', 'KhaNest - Yến trứng dành cho trẻ em Canxi', '16 Log/Thùng', 228000],
    [8, 'DT-YDP70', 'DTNest - Yến trứng đường phèn 70ml', 'DTNEST - Tổ yến đường phèn', '60 Hũ/Thùng', 45000],
    [9, 'DT-YDP70C', 'DTNest - Khay màng co yến trứng đường phèn (6 hũ)', 'DTNEST - Tổ yến đường phèn', '18 Khay/Thùng', 254000],
    [10, 'DT-YDP70L6', 'DTNest - Lốc yến trứng đường phèn (6 hũ)', 'DTNEST - Tổ yến đường phèn', '20 Log/Thùng', 264000],
    [11, 'DT-YDP70HQ', 'DTNest - Hộp quà yến trứng đường phèn (6 hũ)', 'DTNEST - Tổ yến đường phèn', '6 Hộp/Thùng', 290000],
    [12, 'DT-YK70', 'DTNest - Yến trứng dành cho trẻ em 70ml', 'DTNEST - Yến trứng dành cho trẻ em', '60 Hũ/Thùng', 46000],
    [13, 'DT-YK70C', 'DTNest - Khay màng co yến trứng dành cho trẻ em (6 hũ)', 'DTNEST - Yến trứng dành cho trẻ em', '18 Khay/Thùng', 266000],
    [14, 'DT-YK70L6', 'DTNest - Lốc yến trứng dành cho trẻ em (6 hũ)', 'DTNEST - Yến trứng dành cho trẻ em', '20 Log/Thùng', 276000],
    [15, 'DT-YK70HQ', 'DTNest - Hộp quà yến trứng dành cho trẻ em (6 hũ)', 'DTNEST - Yến trứng dành cho trẻ em', '6 Hộp/Thùng', 296000],
    [16, 'DT-YKD70', 'DTNest - Yến trứng không đường 70ml', 'DTNEST - Tổ yến không đường', '60 Hũ/Thùng', 45000],
    [17, 'DT-YKD70HQ', 'DTNest - Hộp quà yến trứng không đường (6 hũ)', 'DTNEST - Tổ yến không đường', '6 Hộp/Thùng', 290000],
    [18, 'DT-YTV70', 'DTNest - Yến trứng đường phèn tự vị 70ml', 'DTNEST - Tổ yến tự vị', '60 Hũ/Thùng', 50000],
    [19, 'DT-YTV70L6', 'DTNest - Lốc yến trứng đường phèn tự vị (6 hũ)', 'DTNEST - Tổ yến tự vị', '20 Log/Thùng', 300000],
    [20, 'DT-YTV70HQ', 'DTNest - Hộp quà yến trứng đường phèn tự vị (6 hũ)', 'DTNEST - Tổ yến tự vị', '6 Hộp/Thùng', 320000],
    [21, 'DT-YDT70', 'DTNest - Yến trứng đông trùng hạ thảo 70ml', 'DTNEST - Tổ yến đông trùng hạ thảo', '60 Hũ/Thùng', 60000],
    [22, 'DT-YDT70L6', 'DTNest - Lốc yến đông trùng hạ thảo (6 hũ)', 'DTNEST - Tổ yến đông trùng hạ thảo', '20 Log/Thùng', 360000],
    [23, 'DT-YDT70HQ', 'DTNest - Hộp quà yến đông trùng hạ thảo (6 hũ)', 'DTNEST - Tổ yến đông trùng hạ thảo', '6 Hộp/Thùng', 380000],
    [24, 'DT-STK70', 'DTNest - TPBS Sữa yến dành cho trẻ em 70ml', 'DTNEST - Yến trứng dành cho trẻ em', '60 Hũ/Thùng', 60000],
    [25, 'DT-STK70C4', 'DTNest - Khay màng co TPBS Sữa yến dành cho trẻ em (4 hũ)', 'DTNEST - Yến trứng dành cho trẻ em', '27 Khay/Thùng', 230000],
    [26, 'DT-YT800', 'DTNest - Yến tươi thô 800g', 'DTNEST - Yến tươi', '18 Thùng/Thùng', 1200000],
    [27, 'DT-RT100', 'Okinawa - Rong nho tách nước (Gói zip 100g)', 'OKINAWA - Rong nho tách nước', '50 Túi/Thùng', 70000],
    [28, 'DT-RH100', 'Okinawa - Rong nho tách nước 100gr (Hộp 5 gói)', 'OKINAWA - Rong nho tách nước', '60 Hộp/Thùng', 85000],
    [29, 'DT-RH240', 'Okinawa - Rong nho tách nước 240gr (Hộp 12 gói)', 'OKINAWA - Rong nho tách nước', '40 Hộp/Thùng', 190000],
    [30, 'TTRN', 'Thạch thanh rong nho (15 cây/Hộp)', '', '28 Hộp/Thùng', 70000],
    [31, 'TTRN500', 'Thạch thanh rong nho 500gr', '', '', 60000],
    [32, 'TTRN1000', 'Thạch thanh rong nho 1000gr', '', '', 120000],
    [33, 'CYRN', 'Chè Yến Rong nho (chén)', 'DTNEST - Chè tổ yến', '45 Chén/Thùng', 110000],
    [34, 'CYNV', 'Chè Yến Ngũ vị (chén)', 'DTNEST - Chè tổ yến', '45 Chén/Thùng', 110000],
    [35, 'HCYTT', 'Hộp chè yến cao cấp Premium (2 rong nho, 2 ngũ vị)', 'DTNEST - Chè tổ yến', '6 Hộp/Thùng', 600000],
    [36, 'CYH4', 'Hộp chè yến cao cấp (2 rong nho, 2 ngũ vị)', 'DTNEST - Chè tổ yến', '6 Hộp/Thùng', 480000],
    [37, 'CYH2', 'Hộp 2 chè yến cao cấp (1 rong nho, 1 ngũ vị)', 'DTNEST - Chè tổ yến', '12 Hộp/Thùng', 250000],
    [38, 'TM4V', 'Thạch mềm rong nho 4 vị', 'OKINAWA - Thạch mềm rong nho 4 vị', '12 Hộp/Thùng', 216000],
    [39, 'BJVD', 'Baby Joy - Nước trái cây yến sào rong nho (vị dâu)', 'Baby Joy - Nước trái cây yến sào rong nho', '10 Hộp/Thùng', 300000],
    [40, 'BJVDL', 'Baby Joy - Nước trái cây yến sào rong nho (vị dưa lưới)', 'Baby Joy - Nước trái cây yến sào rong nho', '10 Hộp/Thùng', 300000],
    [41, 'BJVX', 'Baby Joy - Nước trái cây yến sào rong nho (vị xoài)', 'Baby Joy - Nước trái cây yến sào rong nho', '10 Hộp/Thùng', 300000],
    [42, 'BJVV', 'Baby Joy - Nước trái cây yến sào rong nho (vị vải)', 'Baby Joy - Nước trái cây yến sào rong nho', '10 Hộp/Thùng', 300000],
    [43, 'BJVVQ', 'Baby Joy - Nước trái cây yến sào rong nho (vị việt quất)', 'Baby Joy - Nước trái cây yến sào rong nho', '10 Hộp/Thùng', 300000],
];

// Sản phẩm nổi bật hiển thị ở trang chủ.
const FEATURED_IDS = new Set([1, 8, 21, 26, 27, 30, 33, 39]);

function imageFor(id) {
    if (id >= 33 && id <= 37) {
        return IMAGE.che;
    }

    if ((id >= 27 && id <= 32) || id === 38) {
        return IMAGE.rongNho;
    }

    if (id >= 39 && id <= 43) {
        return IMAGE.nuoc;
    }

    return IMAGE.yen;
}

function descriptionFor({ name, category, spec }) {
    const specLine = spec ? `\n\nQuy cách đóng gói: ${spec}.` : '';

    if (/Nước trái cây/i.test(name)) {
        return `${name} – thức uống dinh dưỡng phối trộn yến sào và rong nho với vị trái cây tự nhiên, tiện lợi cho cả gia đình.\n\nThành phần: nước trái cây, yến sào, rong nho, đường phèn (tùy vị).\n\nHướng dẫn sử dụng: lắc đều trước khi uống, dùng 1–2 hộp mỗi ngày, bảo quản nơi khô mát hoặc ngăn mát tủ lạnh.${specLine}`;
    }

    if (/Chè Yến|Hộp chè|Hộp 2 chè/i.test(name)) {
        return `${name} – chè tổ yến ăn liền cao cấp, vị ngọt thanh, dùng tiện lợi trong mọi thời điểm.\n\nThành phần: tổ yến thật, đường phèn, rong nho / ngũ vị (tùy phiên bản).\n\nHướng dẫn sử dụng: dùng trực tiếp hoặc hâm ấm, bảo quản nơi khô mát, dùng trong ngày sau khi mở nắp.${specLine}`;
    }

    if (/Thạch thanh rong nho/i.test(name)) {
        return `${name} – thanh rong nho dạng que tiện lợi, món ăn vặt lành mạnh thay cho bánh kẹo đường.\n\nThành phần: rong nho, đường ăn kiêng, trái cây cô đặc.\n\nHướng dẫn sử dụng: dùng trực tiếp như snack, bảo quản nơi khô mát, đậy kín sau khi mở.${specLine}`;
    }

    if (/Thạch mềm rong nho/i.test(name)) {
        return `${name} – thạch mềm rong nho bốn vị, mát mẻ, phù hợp cho cả trẻ em và người lớn.\n\nThành phần: rong nho, nước, đường phèn, hương vị trái cây tự nhiên.\n\nHướng dẫn sử dụng: dùng trực tiếp, bảo quản ngăn mát tủ lạnh, dùng trong ngày.${specLine}`;
    }

    if (/Rong nho/i.test(name) || /Rong nho tách nước/i.test(category)) {
        return `${name} – rong nho tách nước Okinawa giữ trọn dinh dưỡng, khô ráo, tiện lợi khi bảo quản.\n\nThành phần: rong nho 100% (không chất bảo quản).\n\nHướng dẫn sử dụng: ngâm nước lạnh 3–5 phút cho rong nở, dùng trực tiếp hoặc trộn salad, nộm; dùng trong ngày sau khi ngâm.${specLine}`;
    }

    if (/Yến tươi/i.test(category)) {
        return `${name} – tổ yến thô nguyên tổ, chưa qua xử lý, giữ nguyên giá trị dinh dưỡng.\n\nThành phần: tổ yến thật 100%.\n\nHướng dẫn sử dụng: ngâm nước, làm sạch lông, chưng cách thủy 20–30 phút, dùng 2–3 lần mỗi tuần; bảo quản nơi khô ráo, tránh ánh nắng trực tiếp.${specLine}`;
    }

    if (/trẻ em/i.test(name) || /trẻ em/i.test(category)) {
        return `${name} – công thức dinh dưỡng dành riêng cho bé, vị nhẹ, dễ uống.\n\nThành phần: tổ yến thật, đường phèn và dưỡng chất bổ sung (taurine, lysine hoặc canxi tùy phiên bản).\n\nHướng dẫn sử dụng: dùng trực tiếp 1 hũ mỗi ngày, không dùng cho trẻ dưới 1 tuổi; bảo quản nơi khô mát hoặc ngăn mát tủ lạnh.${specLine}`;
    }

    return `${name} – sản phẩm tổ yến đóng hũ tiện lợi, dùng ngay không cần chưng.\n\nThành phần: tổ yến thật, đường phèn (tùy phiên bản), nước tinh khiết.\n\nHướng dẫn sử dụng: lắc đều trước khi dùng, uống trực tiếp 1–2 hũ mỗi ngày, bảo quản nơi khô mát hoặc ngăn mát tủ lạnh sau khi mở nắp.${specLine}`;
}

export const mockProducts = RAW_PRODUCTS.map(
    ([id, sku, name, category, spec, price]) => {
        const product = {
            id,
            sku,
            name,
            category,
            spec,
            price,
            stock: 50 + (id % 5) * 10,
            image: imageFor(id),
            featured: FEATURED_IDS.has(id),
        };

        return {
            ...product,
            description: descriptionFor(product),
        };
    },
);

export default mockProducts;
