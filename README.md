# MarmitaFácil

Sistema para marmitarias organizarem o dia: lançar pedidos que chegam pelo WhatsApp, somar a produção da cozinha e acompanhar as entregas por bairro.

## O que dá para fazer

- Ver o resumo de hoje: pedidos, marmitas, faturamento e valores a receber
- Lançar um pedido com cliente, itens, endereço, pagamento e data de entrega
- O WhatsApp, quando informado, precisa ter DDD
- Consultar pedidos, produção e entregas de outro dia
- Buscar um pedido pelo nome, WhatsApp, bairro ou endereço
- Reaproveitar nome, WhatsApp e endereço de quem já pediu
- Ver só os pedidos a receber e copiar ou imprimir a lista de entregas
- Corrigir os dados, os itens e as quantidades de um pedido já lançado
- Mudar o status: novo, em preparo, saiu para entrega, entregue ou cancelado
- Conferir a folha de produção, imprimir ou copiar os totais
- Separar as entregas por bairro, ver a observação do cliente, abrir o WhatsApp e marcar a saída ou a entrega
- Cadastrar, editar, pausar e apagar itens do cardápio, sem repetir o mesmo nome

Na primeira abertura o sistema mostra dados de exemplo da Cozinha da Lapa. Use **Limpar exemplo** para começar com a sua operação.

## Como rodar

```bash
npm install
npm run dev
```

Para conferir as regras de preço, data e WhatsApp:

```bash
npm test
```

O servidor de desenvolvimento usa um banco local em `.pglite/`. Não é preciso configurar banco para testar.

Para produção:

```bash
npm run build
npm start
```

Quando `DATABASE_URL` está definido, o build aplica as migrations em `migrations/` e o app grava nesse Postgres.

## Uso no celular

A navegação principal fica na barra de baixo. O fluxo do dia é: cardápio, novo pedido, produção, entregas.
