<?php

namespace Tests\Feature;

use App\Models\PersonalizedPage;
use App\Models\SocialProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DesempenhoEContratoTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGEM = 'https://mirante.example.org';

    protected function setUp(): void
    {
        parent::setUp();
        config(['mirante.cors_allowed_origins' => self::ORIGEM, 'mirante.app_token' => '']);
    }

    private function h(): array
    {
        return ['Origin' => self::ORIGEM, 'Accept' => 'application/json'];
    }

    private function dono(): User
    {
        return User::create(['name' => 'A', 'email' => 'a@example.org', 'password' => 'segredo123']);
    }

    public function test_lista_publica_nao_expoe_dono_nem_email_e_traz_o_endereco_da_pagina(): void
    {
        $u = $this->dono();
        $p = SocialProject::create(['user_id' => $u->id, 'name' => 'Com página', 'description' => 'd', 'contact_email' => 'x@example.org']);
        SocialProject::create(['user_id' => $u->id, 'name' => 'Sem página', 'description' => 'd']);
        PersonalizedPage::create(['social_project_id' => $p->id, 'url' => 'com-pagina-abc', 'caption' => 'c', 'template' => 1]);

        $r = $this->getJson('/api/socialProjects', $this->h())->assertOk();

        $r->assertJsonPath('data.0.personalized_slug', 'com-pagina-abc');
        $r->assertJsonPath('data.1.personalized_slug', null);
        $this->assertArrayNotHasKey('user_id', $r->json('data.0'));
        $this->assertArrayNotHasKey('contact_email', $r->json('data.0'));
    }

    public function test_lista_publica_tem_cache_curto_e_etag(): void
    {
        $r = $this->getJson('/api/socialProjects', $this->h())->assertOk();
        $this->assertStringContainsString('max-age=20', $r->headers->get('Cache-Control'));
        $this->assertNotEmpty($r->headers->get('ETag'));
    }

    public function test_visitante_sem_login_recebe_200_com_authenticated_false(): void
    {
        $this->getJson('/api/verifyIfIsLogged', $this->h())->assertOk()->assertJsonPath('authenticated', false);
    }

    public function test_pagina_inexistente_da_404_e_nao_500(): void
    {
        $this->getJson('/api/personalized-page/nao-existe', $this->h())->assertStatus(404);
    }

    public function test_pagina_traz_coordenadas_do_projeto(): void
    {
        $u = $this->dono();
        $p = SocialProject::create(['user_id' => $u->id, 'name' => 'P', 'description' => 'd', 'lat' => -22.28, 'lng' => -42.53]);
        PersonalizedPage::create(['social_project_id' => $p->id, 'url' => 'p-1', 'caption' => 'c', 'template' => 2]);

        $this->getJson('/api/personalized-page/p-1', $this->h())
            ->assertOk()
            ->assertJsonPath('data.project.lat', -22.28)
            ->assertJsonPath('data.project.lng', -42.53);
    }

    public function test_editar_sem_foto_nova_mantem_a_foto_e_as_coordenadas(): void
    {
        $u = $this->dono();
        $p = SocialProject::create(['user_id' => $u->id, 'name' => 'P', 'description' => 'd', 'image_path' => 'projectsImages/a.jpg', 'lat' => -22.28, 'lng' => -42.53]);

        $this->actingAs($u)->putJson("/api/socialProject/{$p->id}", ['name' => 'P2', 'description' => 'd2'], $this->h())->assertOk();

        $p->refresh();
        $this->assertSame('P2', $p->name);
        $this->assertSame('projectsImages/a.jpg', $p->image_path);
        $this->assertNotNull($p->lat);
    }

    public function test_meus_projetos_trazem_o_endereco_da_pagina(): void
    {
        $u = $this->dono();
        $p = SocialProject::create(['user_id' => $u->id, 'name' => 'P', 'description' => 'd']);
        PersonalizedPage::create(['social_project_id' => $p->id, 'url' => 'p-2', 'caption' => 'c', 'template' => 1]);

        $this->actingAs($u)->getJson('/api/socialProjectsByLoggedUser', $this->h())
            ->assertOk()
            ->assertJsonPath('data.0.personalized_slug', 'p-2')
            ->assertJsonPath('data.0.has_personalized_page', true);
    }
}
