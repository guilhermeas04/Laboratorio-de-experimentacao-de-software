# Desempenho do PostgreSQL 15.20 e 17.12

Rascunho de apresentação para a banca do Laboratório 5. Cada seção corresponde a um slide.

## 1. Comparação de desempenho entre versões do PostgreSQL

**Na tela**  
PostgreSQL 15.20 e 17.12 sob a mesma carga de consultas  
Laboratório de Experimentação de Software

**Fala**  
Apresentar a pergunta do estudo e explicar que desempenho inclui latência e uso de recursos. [Proposta](proposta-lab05s01.md)

## 2. O experimento comparou as versões em 24 blocos

**Na tela**

- Dois cenários de consulta sobre 100 mil registros sintéticos
- 96 rodadas aceitas em contêineres locais sem rede
- Cada versão iniciou 12 blocos

**Fala**  
Cada bloco testa ambas as versões nos dois cenários. Explicar como o pareamento reduz a influência de condições que variam ao longo da campanha. [Desenho](desenho-lab05s02.md) · [Qualidade](../data/processed/lab05s02-20261121-01_quality.md)

## 3. A latência caiu 4,90% na consulta primária

**Na tela**

- Latência média de 0,4100 ms no 15.20 e 0,3899 ms no 17.12
- Redução observada abaixo do limiar de 10%
- Decisão confirmatória indeterminada

**Exhibit**  
Usar o gráfico de latência por cenário, mantendo as escalas e as unidades de cada painel. [Gráfico de latência](../reports/figures/s02_latency_by_scenario.png)

**Fala**  
O teste t teve p nominal de 0,0026. Explicar por que o desvio de normalidade exige cautela com esse valor e com o intervalo de confiança. Distinguir a magnitude observada do critério prático. [Inferência](inferencia-pareada-lab05s02.md)

## 4. O 17.12 usou mais memória nos dois cenários

**Na tela**

| Cenário | Memória média no 15.20 | Memória média no 17.12 |
|---|---:|---:|
| `customer_total` | 81,36 MB | 82,64 MB |
| `range_summary` | 82,46 MB | 83,62 MB |

**Fala**  
Explicar que memória e CPU foram medidas no contêiner durante o benchmark e que a CPU variou em direções diferentes conforme a consulta. Tratar os contrastes secundários como exploratórios. [Tabela descritiva](../reports/tables/s02_descriptive_by_version_scenario.csv)

## 5. A 1 milhão de consultas por dia, a diferença projetada soma 1,39 h por ano

**Na tela**

- 0,02008 ms a menos por consulta equivalente
- 250 dias de operação no cenário hipotético
- Projeção de tempo acumulado no servidor

**Fala**  
Explicar que a projeção depende da repetição do mesmo perfil de consulta e da manutenção da diferença média. Uma estimativa de custo precisaria de dados sobre infraestrutura, utilização e migração. [Projeção](../reports/tables/s03_operational_impact.json)

## 6. A comparação de desempenho vale para a carga testada

**Na tela**

- Dois cenários sintéticos em um único host
- Redução descritiva de 2,81% na primeira metade e de 6,98% na segunda
- Uma decisão de atualização exige testar a carga real

**Fala**  
Retomar a pergunta do estudo. A latência observada favoreceu o 17.12 na consulta primária, mas ficou abaixo do ganho mínimo definido. Contextualizar o resultado com as limitações de ambiente e carga. [Ameaças à validade](validade-lab05s02.md) · [Relatório](relatorio-lab05s03.md)
