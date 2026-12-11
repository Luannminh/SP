/**
 * Dữ liệu sản phẩm dự phòng – chỉ dùng khi API và database dev đều
 * không khả dụng (ví dụ mở app bằng trình duyệt mà không chạy server).
 *
 * Nguồn dữ liệu duy nhất của dự án: database/seed_data/products.json
 * (lấy từ bảng giá "San_pham_DT_Food_10_26.xlsx" trong Drive SP/Chi tiết).
 * Seeder của Laravel (ProductSeeder) và database SQLite của dev server
 * đều đọc từ file này.
 */

import products from '../../../database/seed_data/products.json';

export const mockProducts = products;

export default mockProducts;
