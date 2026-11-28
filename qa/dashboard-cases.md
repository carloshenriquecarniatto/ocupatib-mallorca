# QA do painel em Chromium

Usar o build de produção temporário e o `now` de `dashboard-fixtures.cjs`.
Bloquear conexões externas, Realtime e escritas. Interceptar a leitura de
relatos com `reports`. Os números esperados são independentes da implementação.

| Cenário | Verificação na interface |
| --- | --- |
| Contagens e porcentagens | Selecionar cada parada de `occupancyCases`; comparar cada número com o respectivo rótulo, incluindo nível com zero votos. |
| Expiração | Sem recarregar nem trocar os dados do backend, avançar o relógio até +2 e +16 min. Conferir as duas transições. Sem amostra válida, não apresentar estimativa de ocupação nem `NaN%`. |
| Horário disponível | Se houver fonte de horários, servir `transit.departures` fora de ordem. Em Consell, o próximo para UIB é QA-10 às 11:05 de Mallorca (5 min). Não escolher o ônibus passado nem o de sentido contrário. |
| Alternativa disponível | Com os mesmos dados e quando alternativas forem aplicáveis, mostrar QA-30. Remover essa partida: manter o próximo ônibus e não oferecer uma alternativa inexistente. |
| Sem partidas | Servir lista vazia, depois apenas partidas passadas. Não exibir contagem regressiva ou partida inventada. |
| Sem fonte ou fonte indisponível | Se não existir integração, validar o estado real de indisponibilidade e os links oferecidos; não simular suporte a horários. Se houver integração, simular erro e conferir que nenhum ETA ou alternativa fictícia substitui a resposta. |

No resultado, distinguir os cenários exercitados no navegador dos que dependem
de uma fonte ainda não implementada. As partidas `QA-*` são fictícias.
