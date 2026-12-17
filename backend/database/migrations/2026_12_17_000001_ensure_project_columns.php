<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * O banco de produção foi criado por um SQL antigo e ficou com migrações marcadas como feitas sem as colunas.
 * Acrescenta só o que faltar; onde já existe, não muda nada.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->acrescentar('social_projects', [
            'instagram_url'   => fn (Blueprint $t) => $t->string('instagram_url')->nullable(),
            'facebook_url'    => fn (Blueprint $t) => $t->string('facebook_url')->nullable(),
            'operating_hours' => fn (Blueprint $t) => $t->text('operating_hours')->nullable(),
            'mission'         => fn (Blueprint $t) => $t->string('mission', 300)->nullable(),
            'seal'            => fn (Blueprint $t) => $t->string('seal')->nullable(),
            'lat'             => fn (Blueprint $t) => $t->decimal('lat', 10, 7)->nullable(),
            'lng'             => fn (Blueprint $t) => $t->decimal('lng', 10, 7)->nullable(),
        ]);
        $this->acrescentar('personalized_pages', [
            'gallery_images' => fn (Blueprint $t) => $t->text('gallery_images')->nullable(),
        ]);
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE personalized_pages ALTER COLUMN caption TYPE text');
        }
    }

    private function acrescentar(string $tabela, array $colunas): void
    {
        foreach ($colunas as $nome => $criar) {
            if (! Schema::hasColumn($tabela, $nome)) {
                Schema::table($tabela, $criar);
            }
        }
    }

    public function down(): void
    {
        // Nada: as colunas pertencem às migrações originais.
    }
};
