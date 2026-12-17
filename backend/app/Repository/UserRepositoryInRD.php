<?php

namespace App\Repository;

use App\Models\User;
use Illuminate\Support\Str;

class UserRepositoryInRD implements UserRepository
{
    /**
     * Quem identifica a pessoa é o número da conta Google, não o e-mail (que pode mudar de dono).
     * Usuário antigo com o mesmo e-mail e ainda sem conta Google é ligado a ela.
     */
    public function porContaGoogle(string $googleId, string $email, string $nome): ?User
    {
        if ($user = User::where('google_id', $googleId)->first()) {
            return $user;
        }
        if ($user = User::where('email', $email)->first()) {
            if ($user->google_id !== null) {
                return null; // o e-mail já é de outra conta Google
            }
            // Senha nova aleatória: quem tiver criado a conta antes com este e-mail não entra mais por ela.
            $user->forceFill(['google_id' => $googleId, 'password' => Str::random(64), 'remember_token' => null])->save();

            return $user;
        }

        // A coluna de senha é obrigatória no banco, mas ninguém entra por senha.
        return User::create(['google_id' => $googleId, 'name' => $nome, 'email' => $email, 'password' => Str::random(64)]);
    }
}
