<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Índices das buscas que o app já faz (o Postgres não cria índice sozinho em chave estrangeira):
 * "meus projetos" (user_id) e "página do projeto" (social_project_id, url).
 * IF NOT EXISTS: pode rodar em banco que já tenha algum deles.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('CREATE INDEX IF NOT EXISTS social_projects_user_id_index ON social_projects (user_id)');
        DB::statement('CREATE INDEX IF NOT EXISTS personalized_pages_social_project_id_index ON personalized_pages (social_project_id)');
        DB::statement('CREATE INDEX IF NOT EXISTS personalized_pages_url_index ON personalized_pages (url)');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS social_projects_user_id_index');
        DB::statement('DROP INDEX IF EXISTS personalized_pages_social_project_id_index');
        DB::statement('DROP INDEX IF EXISTS personalized_pages_url_index');
    }
};
