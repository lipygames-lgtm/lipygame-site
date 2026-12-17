# MEGAKPOP · inteligência de dados

Objetivo: saber quais minijogos o pessoal mais joga, até onde vai, o que compartilha e o que volta, para melhorar com base no que dá certo.

## Privacidade (regras que não mudam)
- Só ids técnicos e contagens. NUNCA: apelido, aniversário, música digitada, texto livre, IP, e-mail.
- Campos de texto aceitam só `[A-Za-z0-9_.:-]` até 40 caracteres (cliente e banco limpam).
- Aparelho = o código aleatório de 16 hex do Hub (`lipy-jogador`; o jogo reaproveita ou cria o mesmo). Sem localStorage: vive só na memória da visita. Nenhum outro identificador persistente (só um carimbo de data `mk-ult` e `mk-dia`, sem código).
- Não coleta em localhost/arquivo/navegador automatizado (modo `off`). Respeita Do Not Track, Global Privacy Control e `lipy-interno` (aparelho do dono).
- `?mk_analytics=log` só registra em `MK.state().hist`; `=dev` envia marcado `env=dev` (painéis ignoram); `=off` desliga.
- Retenção no banco: 180 dias (pg_cron). Menores: nada além do que o Hub já usa.

## Como funciona
`js/analytics.js` (carregado depois de `share.js`) instala "capas" em `go`, `showResult`, `finishGame`, `gameShell`, `quizRound`, `Screens.megamatch/adivinhe/play`, `Share`, `Music`, `Preventa`, `rollCard`, `Screens.hub`. Chamadas diretas nos minigames: `MK.cq` (pergunta atual), `MK.et` (etapa), `MK.q` (resposta). Se o arquivo for bloqueado (adblock), `index.html` define `MK` como no-op.
Envio: fila em memória (máx. 300), lote de até 40 eventos/14 KB a cada 3,5–6 s, `fetch keepalive` para `public.megakpop_enviar` e `sendBeacon` (texto puro, chave na URL) ao esconder/fechar para `megakpop_enviar_saida`. Falha: 3 tentativas com espera crescente, depois descarta. Limite local: rajada de 80, 1 evento/s.
Banco (repo `lipygames-site`): `servidor/megakpop-analytics.sql` (rollback: `servidor/rollback-megakpop.sql`).

## Catálogo de eventos
`jogo` = minijogo (`guess quiz who chant setlist memory booth megamatch adivinhe puzzle dorama …`), `r` = nº da partida na sessão.

| Evento | Campos |
|---|---|
| `sessao` | a=entrada (direto/desafio/share/preventa), n1=1ª vez, n2=dias desde a última visita |
| `jogavel` | n1=ms até o loader sumir, n2=ms até a 1ª tela, n3=modo leve |
| `fim_sessao` | n1=s ativos, n2=telas, n3=partidas, n4=concluídas |
| `tela` | a=tela (lista fechada) |
| `perfil` | a=membro favorito (id), b=era (id) |
| `diario` | n1=sequência de dias |
| `hub_clique` | a=bloco, n1=posição na grade, n2=1º clique da sessão |
| `j_ini` | jogo, r, a=modo (normal/duelo/semana), b=variante (quiz `e:era`/`c:categoria`), n1=nº do minijogo na sessão |
| `j_et` | jogo, r, n1=etapa, n2=total |
| `j_q` | jogo, r, a=id estável da pergunta, b=dica, n1=acertou (1/0, -1 sem certo), n2=tentativas/dicas (MegaMatch: opção), n3=ms |
| `j_fim` | jogo, r, a=modo, b=resultado (win/lose ou membro top1 do MegaMatch), n1=pontos, n2=máx, n3=s, n4=acertos, n5=dicas |
| `j_aband` | jogo, r, a=modo, b=saída (menu/oculto/fechou/outro), n1=etapa, n2=total, n3=s, n4=pontos |
| `cmp_abre` / `cmp_cartao` / `cmp_acao` | jogo, a=tipo / formato / canal (nativo, baixar, copiar, desafio, desafio_copia), b=formato |
| `link_aberto` | jogo, a=desafio/share/semana, b=utm_medium |
| `duelo_aceito`, `duelo_fim`, `duelo_rev` | jogo; fim: a=venceu/empate/perdeu, n1 meu, n2 amigo; rev: a=revanche/outro |
| `dor_ini` `dor_cena` `dor_esc` `dor_fim` `dor_sai` `dor_ocioso` | r, a=episódio, b=cena/final, n1=índice/escolha, n2=total/tipo de escolha, n3 |
| `pacote` | n1=maior raridade, n2=raras+, n3=lendárias |
| `pacote_presente` | pacote grátis após o 2º minigame: a=visto/abriu/depois |
| `dorama_cartao_visto` / `dorama_cartao_clic` | cartão "Viva uma história com {membro}": a=onde (hub/fim_minigame/fim_dorama), b=episódio |
| `dor_dica` | dica "toque para continuar" após 20 s parado: a=episódio, b=escolha/continuar |
| `dor_capa_vista` | vitrine de doramas: capa de episódio apareceu na tela (1 por episódio por visita): a=episódio, b=fileira (destaque/continue/fav/all/unseen) |
| `dor_detalhe` | vitrine: detalhes do episódio abertos ("Mais informações"): a=episódio, b=origem (destaque/cartao) |
| `dor_fileira` | vitrine: fileira rolada pela 1ª vez na visita: a=fileira (continue/fav/all/unseen/soon), b=seta/arrasto/teclado |
| `idioma_trocado` | a=de, b=para, n1=0 automático (aparelho em pt numa página en) / 1 seletor / 2 botão de voltar |
| `mus_toca` `mus_ouvido` `mus_fav` | a=faixa, b=origem/motivo (skip/auto/troca/sai), n1=s ouvidos, n2=duração |
| `pv_card` `pv_abre` `pv_check` `pv_compra` `pv_ok` | funil da pré-venda Dorama+ |
| `ab` | a=experimento, b=variante |
| `mestria_sobe` | Trilha da Fã: jogo, n1=nível novo (1 Bronze … 5 Lendária) |
| `desbloqueio` | Trilha da Fã: a=tipo (stars/cover/room/card/title), b=id (cover, item do quarto, `tr-<jogo>` da carta, jogo do título) |
| `desafio_dia` | Trilha da Fã, 1ª tentativa do dia (a que vale): jogo, n1=pontos, n2=máximo, n3=1 se perfeito |
| `puzzle_nivel` | Quebra-cabeça, início da partida: a=imagem (id), b=modo (normal/dia/duelo), n1=grade (3 a 6). O j_ini do puzzle leva b=`3x3`…`6x6`; j_fim: n1=pontos, n3=s, n4=peças, n5=vezes que usou "ver imagem"; j_et n1=peças no lugar |
| `trilha_aberta` | tela "Trilha da Fã" aberta: a=origem (hub/perfil/fim de partida) |
| `erro` | a=js/promise/recurso, b=mensagem limpa, n1=linha |

Origem/utm: a sessão guarda `utm_source` (ou site de origem; dentro do Hub, a origem da visita do Hub), `utm_campaign`, `utm_content`. Links de compartilhamento do jogo usam `utm_source=megakpop_share`.

## Como ler o painel (studio › painel › "MEGAKPOP")
Períodos 7/14/30/90 dias; cada número é comparado com o período anterior. "Pouca amostra" = menos de 30 partidas (20 respostas por pergunta, 100 sessões por variante de A/B): não tire conclusão.
- **O que fazer agora**: leitura automática (regras em `site-estudio/painel/megakpop-regras.js`, as mesmas do relatório).
- **Ranking / Ordem sugerida**: conclusão suavizada; só sugestão, não altera o Lipy Score.
- **Profundidade**: funil por etapa de cada minijogo e por cena do dorama (−N = saíram ali).
- **Retenção D1/D7 por coorte**, **minijogos por sessão**, **entrada → próximo**, **membros/eras**, **perguntas difíceis** (erro por id), **K-fator**, **duelos**, **músicas**, **pré-venda**, **idioma/país/aparelho**, **origem × favorito**, **A/B**, **tempo até jogável**, **erros**.

## Testes A/B
`hub_ordem` (B = MegaMatch e Adivinhe no topo) e `hub_badge` (B = selo NEW neles). Atribuição fixa por hash do aparelho. Desligar: `AB = { hub_ordem: 0 }` em `analytics.js`; forçar para teste: `?mk_ab=A|B`. Só ordem/rótulo, nenhuma lógica muda.

## Como estender
1. Evento novo: linha no catálogo (`servidor/megakpop-analytics.sql`, insert `megakpop_catalogo`; `a_lista` fecha valores) e rodar `node tools/servidor.cjs sql …`.
2. No jogo: `MK.ev('nome', { j, a, b, n1..n5 })` (já limpa e limita). Preferir "capa" em `install()` a editar o minigame.
3. Teste: `tests/analytics.js` confere que todo evento emitido está no catálogo lido do SQL.
4. Painel: seção em `site-estudio/painel/megakpop.js`; regra de alerta em `megakpop-regras.js`.

## Testes
- Jogo: `node tests/analytics.js` (emissor), `node tests/analytics_real.js` (rede real, env=dev; limpar depois).
- Banco (repo lipygames-site): `node tools/servidor.cjs teste-migracao servidor/megakpop-analytics.sql servidor/testes-megakpop.sql`; `node tools/megakpop-e2e.cjs`; painel: `node tools/megakpop-amostra.cjs && node tools/teste-painel-megakpop.cjs`.
- Relatório: `node tools/megakpop-relatorio.cjs [--amostra]`. Workflow `vigia/.github/workflows/megakpop.yml` (segunda 08:47 BRT); precisa do segredo `MEGAKPOP_PAINEL_CHAVE` no repo do vigia e de `node tools/vigia-publicar.cjs`.

## Handshake com o Hub (pendente do lado do Hub)
O jogo aceita `postMessage({lipy:'jogador', id:'<16 hex>'})` do pai antes do 1º envio para usar o código de aparelho do Hub (útil se o jogo rodar em outra origem). O Hub ainda não envia.
Se o Hub servir uma CÓPIA do jogo (tools/arcade), ela precisa incluir `js/analytics.js` e o `index.html` atualizado.
