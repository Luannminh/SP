<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title', 120);
            $table->string('description', 255)->nullable();
            $table->string('image');
            $table->string('alt')->nullable();
            $table->boolean('artwork')->default(true);
            $table->string('button', 40)->nullable();
            $table->foreignId('category_id')->nullable()->constrained('danh_muc')->nullOnDelete();
            $table->boolean('active')->default(false);
            $table->unsignedInteger('position');
        });

        DB::table('banners')->insert([
            [
                'title' => 'Chè tổ yến rong nho Premium',
                'description' => null,
                'image' => '/image/background/banner_01.png',
                'alt' => 'Chè tổ yến rong nho Premium DTNEST, cho sức khỏe vững vàng',
                'artwork' => true, 'button' => 'Khám phá ngay', 'active' => true, 'position' => 1,
            ],
            [
                'title' => 'Yến sào Khánh Hòa nguyên chất',
                'description' => 'Tuyển chọn tinh túy thiên nhiên, nâng niu sức khỏe mỗi ngày.',
                'image' => '/image/storefront/yen-tho-800g.jpg',
                'alt' => 'Tổ yến thiên nhiên Khánh Hòa',
                'artwork' => false, 'button' => 'Khám phá ngay', 'active' => true, 'position' => 2,
            ],
            [
                'title' => 'Bộ quà tặng sức khỏe doanh nghiệp',
                'description' => 'Trao gửi lời chúc an khang bằng món quà được chăm chút từ tâm.',
                'image' => '/image/storefront/gift-box.jpg',
                'alt' => 'Bộ quà tặng yến sào cao cấp',
                'artwork' => false, 'button' => 'Khám phá ngay', 'active' => true, 'position' => 3,
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('banners');
    }
};
