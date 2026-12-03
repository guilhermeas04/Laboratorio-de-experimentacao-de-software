# Dashboard de apresentação do Lab 5

Abra [index.html](index.html) no navegador com JavaScript habilitado. O
dashboard funciona a partir do checkout, inclusive sem servidor ou conexão.

- **Explorar resultados** muda o cenário, a métrica e a ordem de execução.
  Os indicadores usam pares completos. O gráfico alterna entre valores
  por versão e a diferença 17.12 menos 15.20. Selecione um ponto ou um bloco
  para consultar as medições e acessar os JSONs originais. A tabela permite
  baixar o recorte em CSV.
- **Simular impacto** varia o volume diário e o número de dias de operação.
  A projeção usa exclusivamente a diferença média da consulta primária.
- **Método e conclusão** documenta a coleta, a inferência e seus limites.

Para atualizar o bundle local após regenerar os artefatos de análise,
execute na raiz do repositório:

```powershell
python LAB5/dashboard/build_data.py
```

O script lê o CSV validado, a configuração, a inferência, os diagnósticos
de validade e a projeção da Sprint 3. O bundle preserva o identificador
dos blocos e os caminhos dos registros brutos.
