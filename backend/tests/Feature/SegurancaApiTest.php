<?php

namespace Tests\Feature;

use App\Models\PersonalizedPage;
use App\Models\SocialProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SegurancaApiTest extends TestCase
{
    use GoogleFalso, RefreshDatabase;

    private const ORIGEM = 'https://mirante.example.org';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'mirante.cors_allowed_origins' => self::ORIGEM,
            'mirante.app_token' => '',
        ]);
        $this->prepararGoogle();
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

    public function test_login_com_google_cria_a_conta_uma_vez_e_libera_as_rotas(): void
    {
        $this->entrar()->assertOk()->assertJsonPath('data.name', 'Ana Teste')->assertJsonMissingPath('data.email');
        $this->getJson('/api/socialProjectsByLoggedUser', $this->h())->assertOk();
        $this->getJson('/api/verifyIfIsLogged', $this->h())->assertOk()->assertJsonPath('authenticated', true);

        $this->entrar(['name' => 'Outro nome'])->assertOk();
        $this->assertSame(1, User::count());
    }

    public function test_credencial_que_nao_vale_da_401(): void
    {
        $casos = [
            'de outro aplicativo' => ['aud' => 'outro.apps.googleusercontent.com'],
            'de outro emissor' => ['iss' => 'https://malicioso.example'],
            'vencida' => ['exp' => time() - 3600],
            'do futuro' => ['iat' => time() + 3600],
            'sem e-mail confirmado' => ['email_verified' => false],
            'sem número da conta' => ['sub' => ''],
        ];
        foreach ($casos as $nome => $troca) {
            $this->assertSame(401, $this->entrar($troca)->status(), $nome);
        }
        $this->assertSame(0, User::count());
        $this->getJson('/api/socialProjectsByLoggedUser', $this->h())->assertStatus(401);
    }

    public function test_assinatura_falsa_da_401(): void
    {
        $bom = explode('.', $this->credencial());
        $outro = explode('.', $this->credencial(['sub' => '999']));
        $b64 = fn (array $x) => rtrim(strtr(base64_encode(json_encode($x)), '+/', '-_'), '=');

        $falsas = [
            'dados trocados' => "{$bom[0]}.{$outro[1]}.{$bom[2]}",
            'sem algoritmo' => $b64(['alg' => 'none', 'kid' => 'teste']) . ".{$bom[1]}.",
            'assinada com o certificado como senha' => (function () use ($b64, $bom) {
                $c = $b64(['alg' => 'HS256', 'kid' => 'teste']);
                return "$c.{$bom[1]}." . rtrim(strtr(base64_encode(hash_hmac('sha256', "$c.{$bom[1]}", $this->certificadoGoogle, true)), '+/', '-_'), '=');
            })(),
            'outra chave' => $this->credencial([], openssl_pkey_new(['private_key_bits' => 2048])),
            'chave desconhecida' => $this->credencial([], null, 'nao-existe'),
            'lixo' => 'a.b.c',
        ];
        foreach ($falsas as $nome => $t) {
            $this->assertSame(401, $this->postJson('/api/login/google', ['credential' => $t], $this->h())->status(), $nome);
        }
        $this->postJson('/api/login/google', [], $this->h())->assertStatus(422);
        $this->assertSame(0, User::count());
    }

    public function test_sem_client_id_configurado_ninguem_entra(): void
    {
        config(['mirante.google_client_id' => '']);
        $this->entrar(['aud' => ''])->assertStatus(401);
    }

    public function test_usuario_antigo_com_o_mesmo_email_e_ligado_a_conta_google(): void
    {
        $antigo = $this->usuario('ana@example.org');
        $this->entrar()->assertOk()->assertJsonPath('data.id', $antigo->id);
        $this->assertFalse(password_verify('segredo123', $antigo->refresh()->password));

        // o mesmo e-mail numa outra conta Google não toma a conta da primeira
        $this->postJson('/api/logout', [], $this->h())->assertOk();
        $this->entrar(['sub' => '777'])->assertStatus(401);
    }

    public function test_login_por_senha_nao_existe_mais(): void
    {
        foreach (['login', 'users', 'verifyEmail', 'resetPassword', 'sendPasswordResetEmail'] as $rota) {
            $this->postJson("/api/$rota", ['email' => 'a@example.org', 'password' => 'segredo123'], $this->h())->assertStatus(404);
        }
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
        $this->entrar()->assertOk();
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
        $this->call('OPTIONS', '/api/login/google', [], [], [], [
            'HTTP_ORIGIN' => self::ORIGEM,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertStatus(204)->assertHeader('Access-Control-Allow-Origin', self::ORIGEM);

        $this->call('OPTIONS', '/api/login/google', [], [], [], [
            'HTTP_ORIGIN' => 'https://malicioso.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertStatus(403);
    }

    public function test_escrita_de_origem_estranha_ou_sem_origin_e_bloqueada(): void
    {
        $corpo = ['credential' => $this->credencial()];

        $this->postJson('/api/login/google', $corpo, ['Origin' => 'https://malicioso.example'])->assertStatus(403);
        $this->postJson('/api/login/google', $corpo)->assertStatus(403);
        $this->postJson('/api/login/google', $corpo, $this->h())->assertOk();
    }

    // ---------- Token do app (filtro) ----------

    public function test_filtro_do_token_so_age_quando_configurado(): void
    {
        $this->getJson('/api/socialProjects', $this->h())->assertOk();

        config(['mirante.app_token' => 'token-de-teste']);

        $this->getJson('/api/socialProjects', $this->h())->assertStatus(403);
        $this->getJson('/api/socialProjects', $this->h(['X-App-Key' => 'errado']))->assertStatus(403);
        $this->getJson('/api/socialProjects', $this->h(['X-App-Key' => 'token-de-teste']))->assertOk();
        $this->entrar()->assertStatus(403);
    }

    public function test_token_nao_substitui_o_login(): void
    {
        config(['mirante.app_token' => 'token-de-teste']);

        $this->getJson('/api/socialProjectsByLoggedUser', $this->h(['X-App-Key' => 'token-de-teste']))->assertStatus(401);
    }

    // ---------- Limite de requisições ----------

    public function test_login_tem_limite_de_tentativas(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->postJson('/api/login/google', ['credential' => 'x'], $this->h())->assertStatus(401);
        }
        $this->entrar()->assertStatus(429);
    }
}
