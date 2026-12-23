# 180

Site em Next, TypeScript e GSAP que mostra o prazo e a cobrança das notas de retorno. O nome vem dos 180 dias que a nota tem para voltar.

**[Abrir o painel](https://samuelpedroso-dev.github.io/180-painel/)**

![Painel 180 com dados de demonstração](docs/painel.png)

## Dados

O site abre com dados inventados. Ao escolher a planilha de retornos em .xlsx, por exemplo na pasta do OneDrive do computador, o painel passa a acompanhar o arquivo e relê os dados a cada mudança. A leitura é dentro do navegador, sem envio. Funciona ao vivo no Edge e no Chrome, e nos outros navegadores o arquivo é lido uma vez. Nenhuma planilha entra no repositório.

## Seções

| Seção | Responde |
|---|---|
| Hoje | Quantas notas cobrar, quantas vencem, quais nunca foram cobradas e quais dependem de uma pessoa |
| Prazo | Onde cada nota está nos 180 dias |
| Panorama | Retorno, situação, saldo por idade e fornecedor, tipo de remessa, vencimentos por mês e o que acontece se nenhuma nota voltar |
| Fila | Se o limite diário dá conta, com simulação de 20 dias úteis |
| Fornecedores | Quem concentra as notas em aberto |
| Notas | Busca, filtros, ordenação, ficha de cada nota e cópia para o Excel |

## Menu

| Opção | Serve para |
|---|---|
| Teste | Conferir as notas sem enviar, e mandar um email de teste para os endereços escolhidos |
| Envios | Disparar cobranças, desligado nesta versão pública |
| Automação | Ligar, pausar e mudar o limite diário |
| Histórico | Ver os comandos enviados por este navegador |
| Links | Abrir planilhas, fluxos e repositórios, só na versão da empresa |
| Preferências | Visual cinematográfico ou tradicional, idioma, animações e dados |

O visual tradicional abre com a lista de trabalho, em ordem do que depende de alguém, e segue com os gráficos. Clicar num número ou numa fatia filtra o resto. No fim ficam os dados para corrigir, como número repetido e campo vazio. As preferências ficam guardadas no navegador, em `lib/preferencias.ts`.

Os textos ficam em português no código e a tradução para o inglês em `lib/idioma.ts`.

A cor segue o prazo em todo o site, inclusive no rastro do mouse. Azul de 80 a 120 dias, amarelo até 160, vermelho até 180.

## Rodar

    npm install
    npm run dev
    npm test
    npm run build

O resultado estático fica em `out/`. As regras ficam em `lib/regras.ts` e a leitura da planilha em `lib/planilha.ts`.

## Publicar

Cada envio para a `main` publica o site no GitHub Pages.
