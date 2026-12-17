<?php

namespace App\Services;

use App\Models\User;
use App\Repository\UserRepository;
use Illuminate\Support\Facades\Auth;

class UserService
{
    public function __construct(
        private UserRepository $userRepository,
        private GoogleLogin $google,
    ) {}

    /** Entra com a conta Google; na primeira vez, cria o usuário. null = credencial que não vale. */
    public function loginGoogle(string $credencial): ?User
    {
        $conta = $this->google->conferir($credencial);
        if (! $conta) {
            return null;
        }
        $user = $this->userRepository->porContaGoogle($conta['id'], $conta['email'], $conta['nome']);
        if (! $user) {
            return null;
        }
        Auth::guard('web')->login($user, true);

        return $user;
    }

    public function verifyIfIsLogged(): array
    {
        if (! Auth::check()) {
            return ['authenticated' => false, 'message' => 'Usuário não está logado'];
        }
        $user = Auth::user();

        return ['authenticated' => true, 'data' => ['id' => $user->id, 'name' => $user->name]];
    }

    public function logout(): void
    {
        Auth::guard('web')->logout();
    }
}
