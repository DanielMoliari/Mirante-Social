<?php
namespace App\Http\Controllers;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Services\UserService;
use Illuminate\Support\Facades\Validator;
class UserController extends Controller
{
    private UserService $userService;

    public function __construct(UserService $userService)
    {
        $this->userService = $userService;
    }

    /** Recebe a credencial do botão do Google, confere e abre a sessão. Na primeira vez, cria a conta. */
    public function loginGoogle(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), ['credential' => 'required|string|max:8192']);
        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => 'Dados inválidos'], 422);
        }

        try {
            $user = $this->userService->loginGoogle($validator->validated()['credential']);
        } catch (\Exception $e) {
            // Não devolve $e->getMessage() ao cliente (pode vazar detalhes internos)
            Log::error('Falha no login com Google', ['erro' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Erro interno do servidor'], 500);
        }
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'O Google não confirmou este login'], 401);
        }

        // Novo ID de sessão após o login (evita fixação de sessão)
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json(['success' => true, 'data' => ['id' => $user->id, 'name' => $user->name]], 200);
    }

    public function verifyIfIsLogged(): JsonResponse
    {
        try {
            $result = $this->userService->verifyIfIsLogged();

            // Visitante sem login não é erro: responde 200 com authenticated=false (evita 401 no console de toda página).
            return response()->json($result, 200);

        } catch (\Exception $e) {
            return response()->json([
                'authenticated' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    public function logout(Request $request): JsonResponse
    {
        try {
            $this->userService->logout();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
            return response()->json([
                'success' => true,
                'message' => 'Logout realizado com sucesso'
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
}
