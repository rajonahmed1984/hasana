<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Replaces the Bangla translation (text_bn) for all 114 surahs (6,236 ayahs)
 * with the complete translation set from old.hasanaa.com.
 */
return new class extends Migration
{
    public function up(): void
    {
        $path = database_path('data/ayah_text_bn_old_hasanaa.json');
        if (! file_exists($path)) {
            return;
        }

        $translations = json_decode(file_get_contents($path), true);
        if (! is_array($translations)) {
            return;
        }

        $surahIds = DB::table('surahs')->pluck('id', 'number');

        DB::transaction(function () use ($translations, $surahIds) {
            foreach ($translations as $key => $textBn) {
                [$surahNum, $ayahNum] = explode(':', $key);
                $surahId = $surahIds[(int) $surahNum] ?? null;
                if (! $surahId) {
                    continue;
                }

                DB::table('ayahs')
                    ->where('surah_id', $surahId)
                    ->where('number', (int) $ayahNum)
                    ->update(['text_bn' => $textBn]);
            }
        });

        Cache::forget('offline-pack:quran');
    }

    public function down(): void
    {
        // Forward translation replacement; previous dataset remains in database/seeders/ayahs_all.sql
    }
};
