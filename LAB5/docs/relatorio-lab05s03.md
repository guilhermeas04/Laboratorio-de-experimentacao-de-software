# Desempenho do PostgreSQL 15.20 e 17.12

Rascunho do relatório do Laboratório 5

## Resumo

Em um experimento local com 24 blocos pareados, o PostgreSQL 17.12 apresentou latência média no servidor 4,90% menor que a do 15.20 na consulta primária. O resultado ficou abaixo da redução mínima relevante de 10%. O diagnóstico de normalidade indicou desvio nas diferenças pareadas, deixando indeterminada a decisão confirmatória. O efeito observado se aplica à consulta e ao ambiente testados.

## Pergunta e método

O estudo investiga se o PostgreSQL 17 melhora o desempenho de consultas representativas em condições equivalentes. A campanha usou dois cenários. `customer_total` agrega pedidos de um cliente e `range_summary` agrupa pedidos em uma faixa. Foram usados 100 mil registros sintéticos, quatro clientes na fase concorrente e contêineres descartáveis sem rede, com 1 CPU e 512 MB cada. Cada bloco incluiu ambas as versões em ambos os cenários. A ordem inicial de cada versão ocorreu 12 vezes. O manifesto reconciliou 96 rodadas planejadas e aceitas, com zero falhas e exclusões. [Proposta](proposta-lab05s01.md) · [Desenho experimental](desenho-lab05s02.md) · [Relatório de qualidade](../data/processed/lab05s02-20261121-01_quality.md)

## Resultados

| Cenário | Métrica, média por versão | 15.20 | 17.12 |
|---|---|---:|---:|
| `customer_total` | Latência no servidor (ms) | 0,4100 | 0,3899 |
| `customer_total` | Throughput (consultas/s) | 5.074,37 | 5.095,79 |
| `customer_total` | CPU (%) | 96,85 | 96,99 |
| `customer_total` | Memória (MB) | 81,36 | 82,64 |
| `range_summary` | Latência no servidor (ms) | 3,2036 | 3,1911 |
| `range_summary` | Throughput (consultas/s) | 283,92 | 293,06 |
| `range_summary` | CPU (%) | 96,92 | 96,73 |
| `range_summary` | Memória (MB) | 82,46 | 83,62 |

A diferença média na consulta primária foi de **0,0201 ms** a favor do 17.12. O teste t pareado produziu p nominal de 0,0026, IC nominal de 95% de 0,0078 a 0,0324 ms e Cohen d_z de 0,688. O teste de Shapiro–Wilk indicou desvio de normalidade (p = 0,0052). O teste de Wilcoxon foi exploratório. Os contrastes secundários, avaliados com ajuste de Holm, servem para contextualizar os resultados. As médias mostram maior memória na versão 17.12 em ambos os cenários e variação na direção da CPU, conforme a consulta. [Estatísticas descritivas](../reports/tables/s02_descriptive_by_version_scenario.csv) · [Inferência pareada](inferencia-pareada-lab05s02.md)

## Impacto operacional

Se a diferença média de 0,02008 ms persistisse em uma carga com o mesmo perfil, o tempo acumulado de execução no servidor diminuiria conforme a tabela. A conta multiplica a diferença média pelo número diário de consultas equivalentes e por 250 dias de operação, depois converte milissegundos em horas.

| Consultas equivalentes por dia | Diferença anual de tempo acumulado |
|---:|---:|
| 100 mil | 0,14 h |
| 1 milhão | 1,39 h |
| 10 milhões | 13,95 h |

Os volumes são hipotéticos. A projeção representa soma de tempos de execução no servidor. Tempo de espera percebido, disponibilidade de capacidade, custo de infraestrutura e custo de migração exigiriam medições adicionais. Para uma decisão de atualização motivada por desempenho, a carga real precisaria ser testada com limites de latência e consumo de recursos definidos antes da comparação. [Projeção reproduzível](../reports/tables/s03_operational_impact.json)

## Limitações e conclusão

O pareamento e o balanceamento ajudam a controlar a ordem. Ainda houve variação entre metades dos blocos, com reduções descritivas de 2,81% e 6,98%. A coleta em um único host deixou aberta a influência de condições do sistema. A latência no servidor veio de planos executados antes da fase concorrente. CPU e memória incluem a atividade do contêiner durante a carga, incluindo o cliente de benchmark e o monitoramento. A validade externa se restringe às versões, aos dois cenários e ao ambiente descritos. [Diagnósticos e ameaças à validade](validade-lab05s02.md)

A versão 17.12 apresentou uma redução média de 4,90% na consulta primária. A estimativa ficou abaixo do ganho de 10% definido no desenho. A decisão confirmatória permanece indeterminada, e o estudo deixa em aberto a vantagem de desempenho em produção.
