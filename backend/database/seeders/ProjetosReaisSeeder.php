<?php

namespace Database\Seeders;

use App\Models\SocialProject;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Carga inicial: projetos sociais reais de Nova Friburgo, levantados em fontes
 * públicas (ferramentas/projetos-reais) e gerados em database/data/projetos-reais.json.
 *
 * Todos ficam na conta de MIRANTE_DONO_EMAIL (precisa já ter entrado com o Google).
 * Rodar de novo atualiza pelo nome, sem duplicar. Grava os mesmos campos do
 * cadastro normal (SocialProjectService::createSocialProject).
 *
 *   MIRANTE_DONO_EMAIL=... php artisan db:seed --class=ProjetosReaisSeeder --force
 */
class ProjetosReaisSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('MIRANTE_DONO_EMAIL');
        $dono = $email ? User::where('email', $email)->first() : null;
        if (!$dono) {
            $this->command->error('Defina MIRANTE_DONO_EMAIL com o e-mail de uma conta que já existe.');
            return;
        }

        $lista = json_decode(file_get_contents(database_path('data/projetos-reais.json')), true);
        $novos = $atualizados = 0;

        DB::transaction(function () use ($lista, $dono, &$novos, &$atualizados) {
            foreach ($lista as $p) {
                $dados = [
                    'description'      => $p['description'],
                    'mission'          => $p['mission'] ?? null,
                    'activity_area'    => $p['activity_area'],
                    'target_audiences' => json_encode($p['target_audiences'] ?? []),
                    'needs'            => $p['needs'] ?? null,
                    'address'          => $p['address'] ?? null,
                    'district'         => $p['district'] ?? null,
                    'city'             => 'Nova Friburgo',
                    'state'            => 'RJ',
                    'zip_code'         => $p['zip_code'] ?? null,
                    'phone'            => $p['phone'] ?? null,
                    'contact_email'    => $p['contact_email'] ?? null,
                    'website_url'      => $p['website_url'] ?? null,
                    'instagram_url'    => $p['instagram_url'] ?? null,
                    'facebook_url'     => $p['facebook_url'] ?? null,
                    'operating_hours'  => $p['operating_hours'] ?? null,
                    'lat'              => $p['lat'] ?? null,
                    'lng'              => $p['lng'] ?? null,
                ];
                // imagem só quando a carga tem uma: não apaga foto enviada depois pela tela
                if (! empty($p['image_path'])) {
                    $dados['image_path'] = $p['image_path'];
                }
                $projeto = SocialProject::firstOrNew(['user_id' => $dono->id, 'name' => $p['name']]);
                $projeto->exists ? $atualizados++ : $novos++;
                $projeto->fill($dados)->save();
            }
        });

        $this->command->info("Projetos novos: {$novos}. Atualizados: {$atualizados}.");
    }
}
