<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Tạo tài khoản mẫu mặc định
        User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => bcrypt('password'),
            ]
        );

        // 2. Nạp dữ liệu mẫu từ data_mau.sql
        $sqlPath = database_path('sql/data_mau.sql');

        if (!File::exists($sqlPath)) {
            $this->command?->error("File data_mau.sql không tồn tại tại: {$sqlPath}");
            return;
        }

        $this->command?->info('Đang nạp dữ liệu mẫu từ data_mau.sql...');

        $sql = File::get($sqlPath);

        // Trích xuất các câu lệnh INSERT INTO cho các bảng dữ liệu mẫu
        preg_match_all('/INSERT INTO public\.(danh_muc|san_pham|bien_the_san_pham|hinh_anh_san_pham|khuyen_mai|lo_hang).*?;/s', $sql, $matches);

        if (!empty($matches[0])) {
            DB::transaction(function () use ($matches) {
                if (DB::getDriverName() === 'pgsql') {
                    DB::statement('SET CONSTRAINTS ALL DEFERRED');
                }

                foreach ($matches[0] as $query) {
                    $normalizedQuery = preg_replace('/INSERT INTO public\./i', 'INSERT INTO ', $query);

                    if (DB::getDriverName() !== 'pgsql') {
                        $normalizedQuery = str_replace('OVERRIDING SYSTEM VALUE', '', $normalizedQuery);
                    }

                    DB::unprepared($normalizedQuery);
                }

                // Cập nhật sequence cho PostgreSQL để tránh xung đột id khi tạo mới
                if (DB::getDriverName() === 'pgsql') {
                    $tables = [
                        'danh_muc',
                        'san_pham',
                        'bien_the_san_pham',
                        'hinh_anh_san_pham',
                        'khuyen_mai',
                        'lo_hang',
                    ];
                    foreach ($tables as $table) {
                        DB::statement("SELECT setval(pg_get_serial_sequence('{$table}', 'id'), COALESCE((SELECT MAX(id) FROM {$table}), 1), true)");
                    }
                }
            });

            $this->command?->info('Nạp thành công dữ liệu mẫu từ data_mau.sql!');
        } else {
            $this->command?->warn('Không tìm thấy dữ liệu INSERT INTO trong data_mau.sql.');
        }
    }
}
