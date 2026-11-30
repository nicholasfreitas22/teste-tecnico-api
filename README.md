# Teste Técnico - Consumo de API

Como rodar:
1. node index.js

Decisões:
- Token: renovado automaticamente 5s antes de expirar (getValidToken) e também se a API devolver 401.
- Rate limit: ao receber 429, espera o tempo do header Retry-After e tenta de novo (máx. 5 tentativas).
- Paginação: percorre via nextCursor até ele vir null, sem número de páginas fixo.
- Pedidos: sequenciais (para respeitar o limite de requisições) e o resultado é decidido pelo campo "success" do corpo, não só pelo status HTTP.