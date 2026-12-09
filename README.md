# AFL · Ordens de Serviço

CRUD de ordens de serviço com **front-end e back-end hospedados no Google Apps Script**:

- **Interface:** React 18 + Vite + TypeScript, compilada em um **HTML único** e servida por `HtmlService`
- **Design system:** IBM Carbon (`@carbon/react`) com tipografia **IBM Plex**
- **Comunicação:** `google.script.run` (mesma origem, sem CORS e sem URL de API)
- **Persistência:** Google Sheets
- **Idioma:** português (pt-BR)

```
.
├── apps-script/
│   ├── Code.gs            # Backend: planilha, CRUD e doGet da interface
│   ├── index.html         # Interface compilada (gerada por npm run build)
│   └── appsscript.json
├── web/                   # Código-fonte do front-end
│   ├── scripts/
│   │   └── copy-to-gas.mjs
│   ├── src/
│   │   ├── api/
│   │   │   ├── bridge.ts  # Ponte google.script.run
│   │   │   ├── memory.ts  # Dados de exemplo em memória
│   │   │   └── index.ts
│   │   ├── components/
│   │   ├── App.tsx
│   │   └── styles.scss
│   └── vite.config.ts
├── .clasp.json
└── README.md
```

> `apps-script/index.html` é **gerado**. Não edite esse arquivo à mão: altere o React em `web/src` e rode o build novamente.

## Pré-requisitos

- Node.js 20+
- Conta Google
- [clasp](https://github.com/google/clasp): `npm install -g @google/clasp`

## 1. Desenvolvimento local

```bash
cd web
npm install
npm run dev      # http://localhost:5173
```

Fora do Apps Script não existe `google.script.run`, então o app entra automaticamente em **modo local de desenvolvimento**: os dados de exemplo ficam **apenas em memória**, sem gravar nada no navegador/celular (sem localStorage e sem JSON). Ao recarregar a página, os exemplos voltam. Isso permite evoluir a interface sem tocar na planilha.

Para gerar a interface e publicá-la na pasta do Apps Script:

```bash
npm run build
```

O build:

1. valida o TypeScript;
2. compila React/CSS em um único `dist/index.html` (assets embutidos);
3. copia o resultado para `apps-script/index.html`.

## 2. Configurar a planilha

No editor do Apps Script (https://script.google.com):

1. Execute a função **`configurarPlanilha()`**.
   - Autorize o acesso quando solicitado.
   - Ela cria a planilha **“Ordens de Serviço — AFL”**, a aba `Ordens` com cabeçalhos formatados e guarda o ID nas propriedades do script.
   - Para usar uma planilha existente: `configurarPlanilha('ID_DA_PLANILHA')`.
2. Confirme que a propriedade `SPREADSHEET_ID` foi criada em **Configurações do projeto → Propriedades do script**.

## 3. Publicar front-end + back-end

O `.clasp.json` já aponta para `rootDir: "apps-script"` e o `appsscript.json` declara o App da Web como `USER_DEPLOYING` / `ANYONE`.

```bash
npm run build --prefix web   # gera apps-script/index.html
clasp push                   # envia Code.gs, index.html e appsscript.json
```

Se o projeto clasp ainda não estiver vinculado:

```bash
clasp login
clasp create --type standalone --title "Ordens de Serviço"
# ajuste o scriptId no .clasp.json e rode clasp push
```

Depois, no editor:

1. **Implantar → Nova implantação → App da Web**
2. **Executar como:** `Eu`
3. **Quem tem acesso:** `Qualquer pessoa`
4. Abra a URL terminada em **`/exec`**. É essa URL que entrega o React e executa o backend.

### Atualizações

Sempre que alterar o front-end ou o backend:

```bash
npm run build --prefix web
clasp push
```

E publique uma **nova versão** da implantação (**Gerenciar implantações → Editar → Nova versão**). A URL `/exec` continua a mesma.

## 4. Como as camadas conversam

`doGet()` retorna o HTML da interface:

```js
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('AFL · Ordens de Serviço')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
```

O React detecta `google.script.run` e usa o adaptador `web/src/api/bridge.ts`, que chama funções públicas do servidor:

| Operação | Função no Apps Script |
| --- | --- |
| Listar | `getServiceOrders()` |
| Criar | `createServiceOrder(input)` |
| Atualizar | `updateServiceOrder(id, input)` |
| Excluir | `deleteServiceOrder(id)` |

Não há endpoints HTTP, tokens ou CORS: a chamada acontece dentro do App da Web e herda a permissão da implantação.

## 5. Modelo de dados

Aba `Ordens`, uma linha por ordem:

| Campo | Descrição |
| --- | --- |
| `id` | UUID gerado pelo Apps Script |
| `numeroOS` | Número interno gerado automaticamente no formato `OS-AAAA-0001` |
| `aflCode` | Código AFL |
| `oc` | Ordem de compra (OC) |
| `os` | Número de OS externo/informado |
| `osFamEntrega` | OS FAM de entrega |
| `osFamInstalacao` | OS FAM de instalação |
| `siteId` | Site ID |
| `endId` | End ID |
| `cliente` * | Obrigatório |
| `vendor` * | Obrigatório |
| `descricao` * | Obrigatório |
| `status` | `Aberta`, `Em andamento`, `Aguardando peças`, `Concluída`, `Cancelada` |
| `prioridade` | `Baixa`, `Média`, `Alta`, `Urgente` |
| `responsavel` | Técnico responsável |
| `dataAbertura` | `AAAA-MM-DD` |
| `dataPrevista` | `AAAA-MM-DD` |
| `dataConclusao` | `AAAA-MM-DD` (preenchida ao concluir) |
| `valor` | Valor estimado, ex.: `1250.50` |
| `observacoes` | Texto livre |
| `criadoEm` / `atualizadoEm` | Timestamps ISO |

## 6. Funcionalidades da interface

- Resumo com total, ordens em aberto, em andamento e concluídas
- Identificadores AFL Code, OC, OS, OS FAM Entrega, OS FAM Instalação, Site ID e End ID no cadastro
- AFL Code, OC, OS, Site ID e End ID visíveis na tabela, com rolagem horizontal e coluna de ações fixa em telas menores
- Busca por OS, cliente, vendor, descrição e responsável
- Filtros por status e prioridade
- Ordenação por colunas (OS, cliente, vendor, status, prioridade, datas e valor)
- Destaque de previsões atrasadas
- Criação e edição em modal com validação dos campos obrigatórios
- Exclusão com confirmação
- Notificações de sucesso/erro e estados de carregamento
- Layout responsivo com tema Carbon `g10`

## Observações

- **Persistência:** em produção, cada campo é gravado em sua própria coluna na aba `Ordens` (valores simples de texto/número). Nenhuma ordem é salva como string JSON em uma célula, e nada é persistido no navegador/celular.
- **Permissão:** com `executeAs: USER_DEPLOYING`, o script roda com a conta do publicador e acessa a planilha mesmo que o visitante não tenha permissão nela. Com `access: ANYONE`, qualquer pessoa com a URL pode usar o app e gravar dados. Restrinja a implantação (por exemplo, domínio ou “qualquer pessoa com conta Google”) se os dados forem internos. Não há autenticação própria na aplicação.
- **Cotas:** o Apps Script tem quotas diárias de execução e de tempo por chamada. Para muitos usuários simultâneos, considere paginação e/ou outro backend.
- **Escala:** `getServiceOrders()` lê a aba inteira a cada listagem. Para milhares de linhas, adicione paginação/filtros no servidor.
- **Tamanho:** o HTML único gerado tem cerca de 1,5 MB (212 kB gzip), dentro dos limites do Apps Script.
- **Tipografia:** o IBM Plex é carregado do CDN oficial da IBM (configuração `$use-akamai-cdn` do Carbon), permitido dentro do iframe do `HtmlService`.
- **Rollup WASM:** `web/package.json` fixa `rollup` para `@rollup/wasm-node` via `overrides`. Isso contorna bloqueios de política do Windows ao binário nativo `.node` e não altera o comportamento do build. Em outro sistema operacional você pode remover o bloco `overrides`.
