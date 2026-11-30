<?php

namespace Tests\Unit;

use App\Services\SummaryContract;
use PHPUnit\Framework\TestCase;

class SummaryContractCompareTest extends TestCase
{
    private function normalize(array $section, array &$warnings = []): array
    {
        return (new SummaryContract)->normalize(['status' => 'ok', 'sections' => [$section]], $warnings)->sections;
    }

    public function test_compare_section_is_kept_and_cleaned(): void
    {
        $sections = $this->normalize([
            'type' => 'compare',
            'title' => 'Perbandingan Okt 2025 vs Okt 2026',
            'periods' => [['label' => 'Okt 2025'], ['label' => 'Okt 2026', 'caption' => 'TA 2027/2028']],
            'metrics' => [
                ['label' => 'Membayar uang masuk', 'values' => [163, 324], 'highlight' => true],
                ['label' => 'Animo', 'values' => [705, 'x']],
                ['label' => 'Rusak', 'values' => [1]],
            ],
            'columns' => [['key' => 'masuk', 'label' => 'Uang masuk'], ['key' => 'tempat', 'label' => 'Tempat', 'neutral' => true]],
            'rows' => [['label' => 'SD 13', 'values' => ['masuk' => [121, 99]]], ['label' => 'tanpa nilai']],
            'fill' => ['value' => 'masuk', 'capacity' => 'tempat'],
            'when' => ['unit' => 'all'],
        ]);

        $this->assertCount(1, $sections);
        $compare = $sections[0];
        $this->assertSame('compare', $compare['type']);
        $this->assertSame([163, 324], $compare['metrics'][0]['values']);
        $this->assertTrue($compare['metrics'][0]['highlight']);
        $this->assertSame([705, null], $compare['metrics'][1]['values']);
        $this->assertCount(2, $compare['metrics']);
        $this->assertSame(['masuk' => [121, 99], 'tempat' => [null, null]], $compare['rows'][0]['values']);
        $this->assertCount(1, $compare['rows']);
        $this->assertSame(['value' => 'masuk', 'capacity' => 'tempat'], $compare['fill']);
        $this->assertSame(['unit' => 'all'], $compare['when']);
    }

    public function test_compare_without_two_periods_is_dropped(): void
    {
        $warnings = [];
        $this->assertSame([], $this->normalize(['type' => 'compare', 'periods' => [['label' => 'Okt 2026']]], $warnings));
        $this->assertStringContainsString('periods', $warnings[0]);
    }
}
