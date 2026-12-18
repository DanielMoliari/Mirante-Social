# Coleta de projetos sociais reais de Nova Friburgo (RJ)

Objetivo: levantar projetos sociais, ONGs, associações e coletivos REAIS e ATIVOS do município de Nova Friburgo (sede e os distritos Conselheiro Paulino, Riograndina, Campo do Coelho, Amparo, Mury, Lumiar e São Pedro da Serra), para popular o site Mirante Social (mapa de projetos sociais da cidade). Só o município de Nova Friburgo; ignore Bom Jardim, Cordeiro, Teresópolis etc.

## Regras duras
- Só entra o que existe de verdade e tem pelo menos 1 URL pública que comprove (site próprio, Instagram, Facebook, Google Maps, notícia, prefeitura, Câmara, Mapa das OSCs do IPEA, CNPJ). Nada inventado: campo sem fonte fica null.
- Ativo: tem sinal de vida de 2024 para cá (post, notícia, evento, edital). Sinal só de 2022-2023: inclua com confianca "baixa". Mais velho que isso: não inclua.
- Entram: ONGs, OSCs, associações com ação social, projetos sociais (esporte, cultura, educação, assistência, saúde, meio ambiente, causa animal), coletivos culturais, bancos de alimentos, abrigos, APAE e afins, projetos de igrejas/centros espíritas COM ação social pública (descreva a ação, não o culto), associações de moradores ou de produtores que tenham atividade social concreta.
- Não entram: órgãos de governo (CRAS, secretarias, escolas públicas), empresas, partidos, igrejas sem ação social descrita, clubes privados, perfis pessoais.
- Dados pessoais: nada de CPF, nada de celular pessoal de pessoa física, nada de nome de beneficiário. Telefone/e-mail só se for o contato institucional publicado pela própria organização.
- Descrição com palavras suas (2 a 4 frases, tom simples, o que fazem, para quem, onde). Nunca copie texto da fonte.
- Instagram: o Instagram exige login; use os resultados da busca do Google (snippets) para achar o @ e o sinal de vida. Não tente logar.

## Saída
Acrescente UMA linha JSON por projeto (JSONL, UTF-8) no arquivo que o seu pedido indicar, logo que confirmar cada um (não espere o fim). Leia o arquivo antes para não repetir. Campos:

{"nome": str, "descricao": str, "missao": str|null (1 frase), "area": "Educação"|"Saúde"|"Cultura"|"Esporte"|"Meio Ambiente"|"Assistência Social", "publicos": subconjunto de ["Crianças","Adolescentes","Adultos","Idosos"], "necessidades": str|null (só se a fonte pedir: voluntários, doações etc.), "endereco": str|null (rua e número), "bairro": str|null, "distrito": str|null, "cep": str|null, "telefone": str|null, "email": str|null, "site": str|null, "instagram": str|null (URL completa), "facebook": str|null (URL completa), "horario": str|null, "fontes": [urls], "ultimo_sinal": "AAAA-MM"|null, "confianca": "alta"|"media"|"baixa", "obs": str|null}

Sem meta mínima: qualidade vale mais que volume. Mas seja exaustivo: varie as buscas (nome do bairro + "projeto social", "ONG", "associação", "voluntários", "doações", "instituto", "@ instagram", "nova friburgo"), siga listas e notícias que citem várias entidades.

## Relatório final (no máximo 150 palavras)
Quantos projetos gravou, quantos descartou e por quê, e as fontes que renderam mais. Não cole os projetos no relatório.

## Segunda rodada
Já temos os projetos listados em JA-TEMOS.txt (mesma pasta): não grave nenhum deles de novo. Também já foram descartados por sinal velho ou fora do recorte: Sesc, Mãos de Luz, Pequeno Príncipe, EDUCANF, GAIA, OMEP, Instituto Amigos do Esporte, Escolinha Léo Moura, Capoeira Inclusiva, Bioacqua, Florestar, Creche São José (Paulino), Instituto Rio Bonito de Lumiar.
Não use nenhum script em pasta compartilhada: grave direto no SEU arquivo (por exemplo com `cat >> arquivo <<'FIM'`).

## Terceira rodada: critério ampliado (decisão do Daniel, 18/12/2026)
O Mirante não é só para ONGs grandes. Entra **qualquer serviço que ajude a população de graça ou por preço simbólico** (bem abaixo do mercado, na faixa de até uns R$ 30, como "consulta por R$ 10"), **seja quem for que ofereça**: faculdade, empresa, Sistema S, igreja, clube, coletivo, pessoa jurídica qualquer, ou programa específico da prefeitura.
- Exemplos: clínica-escola de faculdade com fisioterapia, psicologia, odontologia, nutrição ou fonoaudiologia gratuita (Estácio, UFF, UCAM, UERJ); núcleo de prática jurídica gratuito; cursos gratuitos (Senac, Senai, Sesc, Sesi, Sebrae, FAETEC, CEDERJ, ONGs, igrejas); pré-vestibular gratuito; escolinha esportiva gratuita; oficinas culturais gratuitas; mutirão de saúde que se repete; ótica ou dentista social; feira de troca; biblioteca comunitária.
- Programa municipal entra se for um programa com nome e atividade própria (ex.: pré-vestibular social, escolinhas esportivas, oficinas do Ponto de Cultura). Continua fora a repartição comum (posto de saúde, CRAS, CREAS, CAPS, escola, Defensoria, conselho tutelar).
- Evento único que já passou não entra. Precisa estar acontecendo (ou se repetir, com edição de 2025 para cá).
- Na descrição, diga claramente **o custo** ("gratuito", "R$ 10 por sessão") e **como a pessoa consegue** (inscrição, horário, documento, triagem), se a fonte disser.
- Na "obs" ponha "rodada3".
