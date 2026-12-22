<?php

namespace App\Console\Commands;

use App\Services\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SyncPayments extends Command
{
    protected $signature = 'payos:sync {code?}';

    protected $description = 'Đối soát thanh toán payOS theo mã hoặc theo lịch';

    public function handle(PaymentService $payments): int
    {
        $code = $this->argument('code');
        $attempts = DB::table('thanh_toan')->where('phuong_thuc', 'PAYOS');
        if ($code !== null) {
            if (! is_string($code) || ! preg_match('/^[1-9]\d{0,15}$/D', $code)) {
                return self::INVALID;
            }
            $attempts->where('ma_thanh_toan', $code);
        } else {
            $attempts->where(function ($query) {
                $query->where('trang_thai', 'PENDING')->orWhere(function ($recent) {
                    $recent->where('ngay_tao', '>=', now()->subDay()->toIso8601String())
                        ->where('ngay_cap_nhat', '<', now()->subMinutes(15)->toIso8601String());
                });
            })->oldest('ngay_cap_nhat')->limit(50);
        }
        $rows = $attempts->get();
        $failed = $rows->reject(fn ($attempt) => $payments->sync($attempt))->count();
        $this->info("Đã kiểm tra {$rows->count()} yêu cầu, $failed lỗi.");

        return $failed || ($code && $rows->isEmpty()) ? self::FAILURE : self::SUCCESS;
    }
}
