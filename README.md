# SPHubs - Contatos no Z-PRO

Script do Tampermonkey. Ao lado da conversa aberta no Z-PRO, procura o telefone no CRM, mostra a empresa e os cards, e com um clique grava no contato o nome ("Joana | Hotel Beira Rio"), a Empresa e o CNPJ, com Desfazer.

- A única gravação é nome, Empresa e CPF/CNPJ do contato no Z-PRO, só com clique. No CRM ele só lê.
- Um clique no card abre o card na janela do Chrome onde o CRM está aberto. Por isso o script também roda nas páginas do CRM, só para receber esse pedido.
- Mostra os seus cards com o telefone da conversa e os cards abertos da empresa, de qualquer responsável.
- Não envia mensagem e não abre conversa.
- "Baixar registro do teste (JSON)" salva tempos e resultados no computador de quem usa. O script não manda o registro para lugar nenhum.

## Instalar

[Instalar pelo Tampermonkey](https://raw.githubusercontent.com/kazeeki-byte/sphubs-zpro/main/sphubs-zpro.user.js). Depois disso, o Tampermonkey procura versões novas neste mesmo endereço. Precisa estar com o login feito no Z-PRO e no CRM, no mesmo Chrome.

## Mudar o script

Um arquivo só, sem montagem: `sphubs-zpro.user.js`. O que entra na `main` com `@version` maior chega a quem usa.

```
node --check sphubs-zpro.user.js
node tests/zpro.cjs
```

Os testes usam Playwright com um Z-PRO e um CRM fictícios. Nenhum nome, telefone ou dado de cliente entra neste repositório.
