<?php

namespace App\Console\Commands;

use App\Http\Middleware\EnglishDigits;
use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use RuntimeException;

/**
 * Builds www/ (the Capacitor webDir): the whole frontend plus the fixed content (hadith, duas, explore topics),
 * so the Android app opens from its own files. The Quran is not bundled; the app loads it from the server.
 *
 * Run through `npm run app:build`, which builds the assets first and syncs Android afterwards.
 * The bundled files are read by resources/js/app/services/nativeApi.js.
 */
class BundleApp extends Command
{
    protected $signature = 'app:bundle';

    protected $description = 'Bundle the frontend, hadiths and duas into www/ for the Android app';

    // Placeholder host, so the asset URLs of this request can be told apart and made relative
    private const ORIGIN = 'https://bundle.invalid';

    // Hadiths per file; the same as the page size of HadithPage.jsx, so a category page reads one file
    private const CHUNK = 24;

    private const ENTRIES = ['resources/js/app/main.jsx', 'resources/css/app.css'];

    private string $out;

    public function handle(): int
    {
        if (file_exists(public_path('hot'))) {
            $this->error('The Vite dev server is running (public/hot exists). Stop it, then run this again.');

            return self::FAILURE;
        }

        // The requests below are internal: no throttling, sessions or visitor logging
        $this->laravel->instance('middleware.disable', true);
        ini_set('memory_limit', '1024M');

        // Built next to www/ and swapped in at the end, so a failed run never leaves half a bundle
        $this->out = base_path('www.tmp');
        File::deleteDirectory($this->out);
        File::ensureDirectoryExists($this->out);

        $this->bundleShell();
        $this->bundleHadiths();
        $this->putJson('content/dua/categories.json', $this->api('/api/dua/categories')['data']);
        $this->putJson('content/dua/all.json', $this->api('/api/offline/duas')['data']);
        $this->putJson('content/explore-topics.json', $this->api('/api/explore/topics'));

        File::deleteDirectory(base_path('www'));
        if (! File::moveDirectory($this->out, base_path('www'))) {
            throw new RuntimeException('Could not replace www/ (is a file in it open?). The new bundle is in www.tmp/.');
        }

        $size = collect(File::allFiles(base_path('www')))->sum(fn ($file) => $file->getSize());
        $this->info(sprintf('www/ is ready: %.1f MB before APK compression.', $size / 1048576));

        return self::SUCCESS;
    }

    private function bundleShell(): void
    {
        // Asset URLs appear plain in the HTML and with escaped slashes in the inline JSON
        $html = str_replace(
            [self::ORIGIN, str_replace('/', '\/', self::ORIGIN)],
            '',
            $this->get('/')
        );
        File::put("{$this->out}/index.html", $html);
        File::copy(resource_path('native/sw.js'), "{$this->out}/sw.js");

        // Logos uploaded from Admin → Settings
        preg_match_all('#/(?:storage|uploads)/[^"\'?\s]+#', str_replace('\/', '/', $html), $uploads);
        foreach (array_unique($uploads[0]) as $path) {
            $this->copyPublic(ltrim($path, '/'));
        }

        $this->copyPublic('favicon.png');
        foreach (['images', 'sounds'] as $dir) {
            foreach (File::allFiles(public_path($dir)) as $file) {
                // The .jpg files are only for social sharing or are originals of the .webp ones
                if ($file->getExtension() !== 'jpg') {
                    $this->copyPublic($dir . '/' . str_replace('\\', '/', $file->getRelativePathname()));
                }
            }
        }

        foreach ($this->buildFiles() as $file) {
            $this->copyPublic("build/$file");
        }
    }

    /** Every built file of the public app (not the admin panel), following imports in Vite's manifest. */
    private function buildFiles(): array
    {
        $manifest = File::json(public_path('build/manifest.json'));
        $files = [];
        $seen = [];
        $queue = self::ENTRIES;

        while ($queue) {
            $key = array_shift($queue);
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $chunk = $manifest[$key] ?? throw new RuntimeException("$key is missing from the Vite manifest. Run: npm run build");
            array_push($files, $chunk['file'], ...($chunk['css'] ?? []), ...($chunk['assets'] ?? []));
            array_push($queue, ...($chunk['imports'] ?? []), ...($chunk['dynamicImports'] ?? []));
        }

        // The manifest does not list the fonts and images that an entry stylesheet refers to
        foreach (array_unique($files) as $file) {
            if (str_ends_with($file, '.css')) {
                preg_match_all('#url\(["\']?/build/([^"\')?\#]+)#', File::get(public_path("build/$file")), $urls);
                array_push($files, ...$urls[1]);
            }
        }

        return array_unique($files);
    }

    /**
     * content/hadith/{slug}/{n}.json holds CHUNK hadiths each, in display order.
     * index.json has the categories and, for the "all" list, the category of every hadith in global order.
     */
    private function bundleHadiths(): void
    {
        $categories = $this->api('/api/hadith/categories')['data'];
        $rank = [];

        foreach ($categories as $i => $category) {
            $hadiths = $this->api('/api/offline/hadiths/' . rawurlencode($category['slug']))['data'];
            foreach ($hadiths as $hadith) {
                $rank[$hadith['id']] = $i;
            }
            foreach (array_chunk($hadiths, self::CHUNK) as $n => $chunk) {
                $this->putJson("content/hadith/{$category['slug']}/$n.json", $chunk);
            }
            $categories[$i]['items_count'] = count($hadiths);
            $this->line("  {$category['slug']}: " . count($hadiths));
        }

        $order = \App\Models\Hadith::query()->active()->ordered()->pluck('id')
            ->filter(fn ($id) => isset($rank[$id])) // hadiths of inactive categories have no file
            ->map(fn ($id) => $rank[$id])
            ->values();

        $this->putJson('content/hadith/index.json', [
            'chunk' => self::CHUNK,
            'categories' => $categories,
            'order' => $order,
        ]);
    }

    private function api(string $path): array
    {
        return json_decode($this->get($path), true, 512, JSON_THROW_ON_ERROR);
    }

    /** The response a visitor would get, including the Bengali → English digits conversion. */
    private function get(string $path): string
    {
        $request = Request::create(self::ORIGIN . $path);
        $response = (new EnglishDigits)->handle($request, fn ($r) => $this->laravel->make(Kernel::class)->handle($r));

        if ($response->getStatusCode() !== 200) {
            throw new RuntimeException("$path answered {$response->getStatusCode()}");
        }

        return $response->getContent();
    }

    private function putJson(string $path, mixed $data): void
    {
        File::ensureDirectoryExists(dirname("{$this->out}/$path"));
        File::put("{$this->out}/$path", json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
    }

    private function copyPublic(string $path): void
    {
        File::ensureDirectoryExists(dirname("{$this->out}/$path"));
        if (! File::copy(public_path($path), "{$this->out}/$path")) {
            throw new RuntimeException("Could not copy public/$path");
        }
    }
}
