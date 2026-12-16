<?php

namespace Tests\Feature;

use App\Models\PersonalizedPage;
use App\Models\SocialProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class SegurancaApiTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGEM = 'https://mirante.example.org';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'mirante.cors_allowed_origins' => self::ORIGEM,
            'mirante.app_token' => '',
        ]);

        // As migrations do projeto não criam `validations` (só o database.sql).
        if (! Schema::hasTable('validations')) {
            Schema::create('validations', function ($t) {
                $t->id();
                $t->string('type');
                $t->unsignedBigInteger('user_id');
                $t->string('code', 6);
                $t->string('time')->nullable();
                $t->timestamps();
            });
        }
    }

    private function h(array $extra = []): array
    {
        return array_merge(['Origin' => self::ORIGEM, 'Accept' => 'application/json'], $extra);
    }

    private function usuario(string $email = 'a@example.org'): User
    {
        return User::create(['name' => 'A', 'email' => $email, 'password' => 'segredo123']);
    }

    private function projeto(User $dono): SocialProject
    {
        return SocialProject::create(['user_id' => $dono->id, 'name' => 'Projeto', 'description' => 'd']);
    }

    // ---------- Autenticação ----------

    public function test_rotas_sensiveis_sem_login_dao_401(): void
    {
        $dono = $this->usuario();
        $p = $this->projeto($dono);
        $pagina = PersonalizedPage::create(['social_project_id' => $p->id, 'url' => 'x', 'caption' => 'c', 'template' => 1]);

        $this->getJson('/api/socialProjectsByLoggedUser', $this->h())->assertStatus(401);
        $this->getJson("/api/socialProject/{$p->id}", $this->h())->assertStatus(401);
        $this->postJson('/api/socialProject', ['name' => 'x', 'description' => 'y'], $this->h())->assertStatus(401);
        $this->putJson("/api/socialProject/{$p->id}", ['name' => 'x', 'description' => 'y'], $this->h())->assertStatus(401);
        $this->deleteJson("/api/socialProject/{$p->id}", [], $this->h())->assertStatus(401);
        $this->postJson("/api/personalized-page/{$pagina->id}/gallery", [], $this->h())->assertStatus(401);

        $this->assertDatabaseHas('social_projects', ['id' => $p->id]);
    }

    public function test_login_cria_sessao_e_libera_as_rotas(): void
    {
        $this->usuario();

        $this->postJson('/api/login', ['email' => 'a@example.org', 'password' => 'segredo123'], $this->h())
            ->assertOk()->assertJsonPath('data.email', 'a@example.org');

        $this->getJson('/api/socialProjectsByLoggedUser', $this->h())->assertOk();
        $this->getJson('/api/verifyIfIsLogged', $this->h())->assertOk()->assertJsonPath('authenticated', true);
    }

    public function test_login_errado_da_401_sem_revelar_se_o_email_existe(): void
    {
        $this->usuario();

        $erradoSenha = $this->postJson('/api/login', ['email' => 'a@example.org', 'password' => 'errada1'], $this->h());
        $erradoEmail = $this->postJson('/api/login', ['email' => 'nao@example.org', 'password' => 'errada1'], $this->h());

        $erradoSenha->assertStatus(401);
        $erradoEmail->assertStatus(401);
        $this->assertSame($erradoSenha->json(), $erradoEmail->json());
    }

    public function test_usuario_nao_mexe_em_projeto_de_outro(): void
    {
        $dono = $this->usuario('dono@example.org');
        $outro = $this->usuario('outro@example.org');
        $p = $this->projeto($dono);

        $this->actingAs($outro);

        $this->deleteJson("/api/socialProject/{$p->id}", [], $this->h());
        $this->assertDatabaseHas('social_projects', ['id' => $p->id]);
    }

    public function test_galeria_so_para_o_dono_do_projeto(): void
    {
        $dono = $this->usuario('dono@example.org');
        $outro = $this->usuario('outro@example.org');
        $p = $this->projeto($dono);
        $pagina = PersonalizedPage::create(['social_project_id' => $p->id, 'url' => 'x', 'caption' => 'c', 'template' => 1]);

        $this->actingAs($outro)
            ->postJson("/api/personalized-page/{$pagina->id}/gallery", [], $this->h())
            ->assertStatus(403);

        $this->actingAs($dono)
            ->postJson("/api/personalized-page/{$pagina->id}/gallery", [], $this->h())
            ->assertOk();
    }

    public function test_logout_encerra_a_sessao(): void
    {
        $this->usuario();
        $this->postJson('/api/login', ['email' => 'a@example.org', 'password' => 'segredo123'], $this->h())->assertOk();
        $this->postJson('/api/logout', [], $this->h())->assertOk();
        $this->getJson('/api/socialProjectsByLoggedUser', $this->h())->assertStatus(401);
    }

    // ---------- CORS / Origin ----------

    public function test_cors_ecoa_so_a_origem_autorizada(): void
    {
        $this->getJson('/api/socialProjects', $this->h())
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', self::ORIGEM)
            ->assertHeader('Access-Control-Allow-Credentials', 'true');

        $r = $this->getJson('/api/socialProjects', ['Origin' => 'https://malicioso.example', 'Accept' => 'application/json']);
        $r->assertOk();
        $this->assertNull($r->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_preflight_so_para_origem_autorizada(): void
    {
        $this->call('OPTIONS', '/api/login', [], [], [], [
            'HTTP_ORIGIN' => self::ORIGEM,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertStatus(204)->assertHeader('Access-Control-Allow-Origin', self::ORIGEM);

        $this->call('OPTIONS', '/api/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://malicioso.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertStatus(403);
    }

    public function test_escrita_de_origem_estranha_ou_sem_origin_e_bloqueada(): void
    {
        $this->usuario();
        $corpo = ['email' => 'a@example.org', 'password' => 'segredo123'];

        $this->postJson('/api/login', $corpo, ['Origin' => 'https://malicioso.example'])->assertStatus(403);
        $this->postJson('/api/login', $corpo)->assertStatus(403);
        $this->postJson('/api/login', $corpo, $this->h())->assertOk();
    }

    // ---------- Token do app (filtro) ----------

    public function test_filtro_do_token_so_age_quando_configurado(): void
    {
        $this->getJson('/api/socialProjects', $this->h())->assertOk();

        config(['mirante.app_token' => 'token-de-teste']);

        $this->getJson('/api/socialProjects', $this->h())->assertStatus(403);
        $this->getJson('/api/socialProjects', $this->h(['X-App-Key' => 'errado']))->assertStatus(403);
        $this->getJson('/api/socialProjects', $this->h(['X-App-Key' => 'token-de-teste']))->assertOk();
        $this->postJson('/api/login', ['email' => 'a@example.org', 'password' => 'segredo123'], $this->h())->assertStatus(403);
    }

    public function test_token_nao_substitui_o_login(): void
    {
        config(['mirante.app_token' => 'token-de-teste']);

        $this->getJson('/api/socialProjectsByLoggedUser', $this->h(['X-App-Key' => 'token-de-teste']))->assertStatus(401);
    }

    // ---------- Limite de requisições ----------

    public function test_login_tem_limite_de_tentativas(): void
    {
        $this->usuario();
        $corpo = ['email' => 'a@example.org', 'password' => 'errada1'];

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', $corpo, $this->h())->assertStatus(401);
        }
        $this->postJson('/api/login', $corpo, $this->h())->assertStatus(429);
        // até a senha certa fica bloqueada durante a janela
        $this->postJson('/api/login', ['email' => 'a@example.org', 'password' => 'segredo123'], $this->h())->assertStatus(429);
    }

    public function test_codigo_de_seis_digitos_nao_aceita_forca_bruta(): void
    {
        $u = $this->usuario();
        $corpo = ['email' => $u->email, 'code' => '000000', 'password' => 'novasenha1'];

        $statuses = [];
        for ($i = 0; $i < 12; $i++) {
            $statuses[] = $this->postJson('/api/resetPassword', $corpo, $this->h())->status();
        }

        $this->assertContains(429, $statuses);
        $this->assertSame(5, count(array_filter($statuses, fn ($s) => $s !== 429)));
    }

    public function test_envio_de_email_de_recuperacao_tem_limite(): void
    {
        $u = $this->usuario();

        $statuses = [];
        for ($i = 0; $i < 5; $i++) {
            $statuses[] = $this->postJson('/api/sendPasswordResetEmail', ['email' => $u->email], $this->h())->status();
        }

        $this->assertSame([200, 200, 200, 429, 429], $statuses);
    }
}
