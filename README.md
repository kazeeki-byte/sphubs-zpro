# SPHubs - Contatos no Z-PRO

Script do Tampermonkey. Ao lado da conversa aberta no Z-PRO, procura o telefone no CRM, mostra a empresa e os cards, e põe a empresa no nome do contato com um clique ("Joana | Hotel Beira Rio"), com Desfazer.

- A única gravação é o nome do contato no Z-PRO, só com clique. No CRM ele só lê.
- Não envia mensagem e não abre conversa.

## Instalar

[Instalar pelo Tampermonkey](https://raw.githubusercontent.com/kazeeki-byte/sphubs-zpro/main/sphubs-zpro.user.js). Depois disso, o Tampermonkey procura versões novas neste mesmo endereço. Precisa estar com o login feito no Z-PRO e no CRM, no mesmo Chrome.

## Mudar o script

Um arquivo só, sem montagem: `sphubs-zpro.user.js`. O que entra na `main` com `@version` maior chega a quem usa.

```
node --check sphubs-zpro.user.js
node tests/zpro.cjs
```

Os testes usam Playwright com um Z-PRO e um CRM fictícios. Nenhum nome, telefone ou dado de cliente entra neste repositório.
