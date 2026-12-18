<?php

namespace Tests\Feature;

use App\Models\SocialProject;
use App\Models\User;
use Database\Seeders\ProjetosReaisSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjetosReaisSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_carga_inicial_entra_uma_vez_na_conta_do_dono(): void
    {
        $dono = User::create(['name' => 'Dono', 'email' => 'dono@mirante.test', 'password' => 'x']);
        putenv('MIRANTE_DONO_EMAIL=dono@mirante.test');
        $lista = json_decode(file_get_contents(database_path('data/projetos-reais.json')), true);

        $this->seed(ProjetosReaisSeeder::class);
        $this->seed(ProjetosReaisSeeder::class);

        $this->assertSame(count($lista), SocialProject::count());
        $this->assertSame(count($lista), SocialProject::where('user_id', $dono->id)->count());

        $p = $lista[0];
        $salvo = SocialProject::where('name', $p['name'])->first();
        $this->assertSame($p['activity_area'], $salvo->activity_area);
        $this->assertSame('Nova Friburgo', $salvo->city);
        putenv('MIRANTE_DONO_EMAIL');
    }

    public function test_carga_traz_a_imagem_e_nao_apaga_foto_enviada_depois(): void
    {
        $dono = User::create(['name' => 'Dono', 'email' => 'dono@mirante.test', 'password' => 'x']);
        putenv('MIRANTE_DONO_EMAIL=dono@mirante.test');
        $lista = json_decode(file_get_contents(database_path('data/projetos-reais.json')), true);
        $com = collect($lista)->first(fn ($p) => ! empty($p['image_path']));
        $sem = collect($lista)->first(fn ($p) => empty($p['image_path']));

        $this->seed(ProjetosReaisSeeder::class);
        if ($com) {
            $this->assertSame($com['image_path'], SocialProject::where('name', $com['name'])->value('image_path'));
        }
        if ($sem) {
            SocialProject::where('name', $sem['name'])->update(['image_path' => 'projectsImages/enviada.jpg']);
            $this->seed(ProjetosReaisSeeder::class);
            $this->assertSame('projectsImages/enviada.jpg', SocialProject::where('name', $sem['name'])->value('image_path'));
        }
        putenv('MIRANTE_DONO_EMAIL');
    }

    public function test_sem_dono_nao_grava_nada(): void
    {
        putenv('MIRANTE_DONO_EMAIL=ninguem@mirante.test');
        $this->seed(ProjetosReaisSeeder::class);
        $this->assertSame(0, SocialProject::count());
        putenv('MIRANTE_DONO_EMAIL');
    }
}
