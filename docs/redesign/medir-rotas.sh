#!/bin/zsh
# Mede as rotas da API (p50/p95, 1o byte, tamanho). Uso: medir-rotas.sh <idProjeto> [repeticoes]
# Lê token e login de teste de ~/.config/mirante-social-redesign/env (fora do git).
source ~/.config/mirante-social-redesign/env
API=${API:-http://127.0.0.1:47811}; N=${2:-15}; ID=${1:?id}
H=(-H "X-App-Key: $MIRANTE_PREVIEW_APP_TOKEN" -H "Origin: http://127.0.0.1:47812" -H "Accept: application/json")
JAR=$(mktemp); curl -s -c $JAR "${H[@]}" -H 'Content-Type: application/json' -d "{\"email\":\"$MIRANTE_PREVIEW_DEMO_EMAIL\",\"password\":\"$MIRANTE_PREVIEW_DEMO_SENHA\"}" $API/api/login -o /dev/null
printf "%-44s %-7s %4s %6s %6s %6s %8s\n" rota status n min p50 p95 tamanho
for r in /api/socialProjects /api/personalized-page/exemplo-1 /api/personalized-page/slug-by-project/$ID /api/verifyIfIsLogged /api/socialProjectsByLoggedUser /api/socialProject/$ID; do
  ts=(); st=""; sz=0
  for i in $(seq $N); do
    out=$(curl -s -b $JAR -o /dev/null "${H[@]}" -w "%{http_code} %{time_total} %{size_download}" $API$r)
    st=${out%% *}; rest=${out#* }; ts+=(${rest%% *}); sz=${rest##* }; sleep 0.2
  done
  sorted=($(printf "%s\n" $ts | sort -n))
  p50=${sorted[$(( (N+1)/2 ))]}; p95=${sorted[$(( N*95/100 > 0 ? N*95/100 : 1 ))]}
  printf "%-44s %-7s %4s %6.0f %6.0f %6.0f %6.1f KB\n" $r $st $N $(( ${sorted[1]}*1000 )) $(( p50*1000 )) $(( p95*1000 )) $(( sz/1024.0 ))
done
rm -f $JAR
