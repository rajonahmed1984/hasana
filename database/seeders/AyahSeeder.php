<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AyahSeeder extends Seeder
{
    /**
     * Seed all 6,236 Ayahs with Arabic and Bengali translation.
     */
    public function run(): void
    {
        $sqlPath = database_path('seeders/ayahs_all.sql');
        if (file_exists($sqlPath)) {
            DB::unprepared(file_get_contents($sqlPath));
        }

        $bnPath = database_path('data/ayah_text_bn_old_hasanaa.json');
        if (file_exists($bnPath)) {
            $translations = json_decode(file_get_contents($bnPath), true);
            if (is_array($translations)) {
                $surahIds = DB::table('surahs')->pluck('id', 'number');
                DB::transaction(function () use ($translations, $surahIds) {
                    foreach ($translations as $key => $textBn) {
                        [$surahNum, $ayahNum] = explode(':', $key);
                        $surahId = $surahIds[(int) $surahNum] ?? null;
                        if ($surahId) {
                            DB::table('ayahs')
                                ->where('surah_id', $surahId)
                                ->where('number', (int) $ayahNum)
                                ->update(['text_bn' => $textBn]);
                        }
                    }
                });
            }
        }
    }
}
