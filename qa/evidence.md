# Prova E2E — 28 de novembro de 2026

**Supabase Cloud autorizado: passou.** Build de produção em diretório temporário, Next em `127.0.0.1:19479`, dois contextos Chromium independentes. Sem interceptação de rede nem OAuth no teste Cloud.

| Evidência | Observado |
|---|---|
| Emissor | Binissalem, “Lotado”; exatamente um `POST /rest/v1/reports`, HTTP 201 |
| Registro | `0dcbee09-5fd6-4239-8526-72f05787dfff`, criado em `2026-11-28T11:14:43.007947Z` |
| Receptor | Consell; subscrição confirmada antes do envio, evento `postgres_changes` de `INSERT` em `public.reports` recebido por WSS |
| Correlação | O GET do receptor continha o UUID do evento. O painel exibiu “Lotado”, Binissalem e o timestamp do registro, sem recarregar a página |
| Duração observada | 465 ms entre o início do clique e o fim das verificações; medição única, não um benchmark |

O registro de demonstração permanece na base. Reexecutar `qa/browser-build.sh --cloud-one-report` cria outro registro; essa execução não foi repetida.

**Prova local separada:** PostgreSQL 17 e PostgREST v16.5 reais em contêineres descartáveis; papéis e publicação provisionados por fixture antes da migração. O gateway foi simulado e o WebSocket fechado. Passaram inserção e leitura anônimas, restrições de nível e parada, rejeição de alteração, exclusão e timestamp fornecido pelo cliente. No Chromium passaram envio, atualização periódica no segundo contexto, exclusão da própria parada, offline/recuperação e desaparecimento do relato após avançar o relógio do leitor em 16 minutos. Esses testes não gravaram dados na nuvem.
