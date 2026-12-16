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
│   ├── Code.gs            # Entrada: doGet, API pública e configuração da planilha
│   ├── Orders.gs          # CRUD e validação das ordens
│   ├── Attachments.gs     # Anexos no Google Drive
│   ├── Comments.gs        # Comentários
│   ├── RequiredDocuments.gs # Documentos obrigatórios para conclusão da OS
│   ├── Storage.gs         # Acesso à planilha e serialização das linhas
│   ├── Utils.gs           # Utilitários de texto, datas e valores
│   ├── index.html         # Interface compilada (gerada por npm run build)
│   └── appsscript.json
├── web/                   # Código-fonte do front-end
│   ├── scripts/
│   │   └── copy-to-gas.mjs
│   ├── src/
│   │   ├── api/
│   │   │   ├── bridge.ts  # Ponte google.script.run
│   │   │   ├── memory/
│   │   │   │   ├── index.ts  # Adaptador local em memória
│   │   │   │   └── seed.ts   # Dados de exemplo
│   │   │   └── index.ts
│   │   ├── components/
│   │   │   ├── layout/       # Shell, PageHeader, feedback e toast
│   │   │   ├── orders/       # Listagem, tabela, filtros e formulário
│   │   │   └── order-detail/ # Detalhes, anexos e comentários
│   │   ├── hooks/            # useOrders, useHashRoute, useToast e useCurrentUserEmail
│   │   ├── lib/              # Regras puras: filtros, anexos, comentários e formulário
│   │   ├── styles/           # Parciais SCSS por domínio
│   │   ├── styles.scss       # Entrada dos estilos Carbon + parciais
│   │   ├── App.tsx           # Composição da aplicação
│   │   ├── format.ts
│   │   ├── orderTags.ts
│   │   └── types.ts
│   └── vite.config.ts
├── .clasp.json
└── README.md
```

O front-end separa regras puras (`lib/`), estado e efeitos (`hooks/`), componentes de interface por domínio (`components/`) e estilos (`styles/`). No Apps Script, cada arquivo `.gs` tem uma responsabilidade única e compartilha o escopo global da aplicação.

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
3. **Quem tem acesso:** `Qualquer pessoa com conta Google` (ou `Somente eu` / público dentro do domínio, conforme a necessidade)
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
| Enviar anexo | `uploadServiceOrderAttachment(orderId, file)` |
| Remover anexo | `deleteServiceOrderAttachment(orderId, attachmentId)` |
| Adicionar documento obrigatório | `addServiceOrderRequiredDocument(orderId, document)` |
| Enviar arquivo de documento obrigatório | `uploadServiceOrderRequiredDocumentFile(orderId, documentId, file)` |
| Remover documento obrigatório | `deleteServiceOrderRequiredDocument(orderId, documentId)` |
| Usuário logado | `getCurrentUserEmail()` |
| Adicionar comentário | `addServiceOrderComment(orderId, comment)` |
| Remover comentário | `deleteServiceOrderComment(orderId, commentId)` |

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
| `status` | `Aberta`, `Em andamento`, `Aguardando peças`, `Concluída` (exige todos os documentos obrigatórios enviados), `Cancelada` |
| `prioridade` | `Baixa`, `Média`, `Alta`, `Urgente` |
| `responsavel` | Técnico responsável |
| `dataAbertura` | `AAAA-MM-DD` |
| `dataPrevista` | `AAAA-MM-DD` |
| `dataConclusao` | `AAAA-MM-DD` (preenchida ao concluir) |
| `valor` | Valor estimado, ex.: `1250.50` |
| `observacoes` | Texto livre |
| `criadoEm` / `atualizadoEm` | Timestamps ISO |
| `anexos` | JSON com os metadados dos anexos complementares (`id`, `nome`, `tipo`, `tamanho`, `url`, `criadoEm`); o conteúdo dos arquivos fica no Google Drive |
| `comentarios` | JSON com a lista de comentários (`id`, `autor` = e-mail do usuário logado, `texto`, `criadoEm`) |
| `documentosObrigatorios` | JSON com o checklist de documentos (`id`, `titulo`, `criadoEm`, `arquivo` com os mesmos metadados de anexo ou `null` quando pendente) |

## 6. Funcionalidades da interface

- UI Shell (`Header`) e `PageHeader` do Carbon com breadcrumb, título, subtítulo e ações globais da página (Atualizar e Nova ordem); a barra de breadcrumbs permanece fixa ao rolar e reúne as ações quando o cabeçalho é recolhido
- Resumo em tiles Carbon com total, ordens em aberto, em andamento e concluídas
- Busca por OS, cliente, vendor, descrição e responsável com o componente `Search`
- Filtros por status e prioridade com `Dropdown` e ação para limpar filtros
- Tabela Carbon com ordenação em três estados (crescente, decrescente e sem ordenação), tags de status e prioridade, destaque de previsões atrasadas, coluna de ações fixa e rolagem horizontal
- Página de detalhes da ordem em `#/ordens/:id`, aberta pelo número da OS ou pela ação Ver detalhes, com resumo em tiles, informações do serviço, prazos e identificadores em `StructuredList`, além das ações Voltar, Editar e Excluir
- Seção **Documentos para conclusão** na coluna principal da página de detalhes: permite adicionar vários campos de upload com título próprio, com contador `enviados/total`, validação de título vazio ou duplicado, upload/substituição/remoção de arquivo por campo e bloqueio do checklist após a conclusão da OS
- Seção de anexos complementares na página de detalhes com `FileUploaderDropContainer` e `ContainedList`: envio por seleção ou arrastar e soltar, múltiplos arquivos, validação de tipo e tamanho, lista com nome, tipo, tamanho, data de envio, ação para abrir/baixar e remoção
- Conclusão da OS condicionada aos documentos obrigatórios: é necessário pelo menos um documento obrigatório e todos precisam ter arquivo para definir o status como `Concluída`; uma OS concluída bloqueia alterações no checklist, e uma nova ordem deve ser criada com outro status antes de receber os documentos e ser concluída
- Seção de comentários na coluna principal da página de detalhes: formulário apenas com o comentário (`TextArea`), autor preenchido automaticamente com o e-mail da conta Google logada (exibido em “Comentando como …”), validação e foco no campo inválido, contador, histórico com avatar de iniciais, e-mail, data/hora, quebra de linhas e remoção de comentários
- Navegação por hash (`#/ordens` e `#/ordens/:id`) com suporte ao botão voltar do navegador e a links diretos para a página de detalhes
- Estados de carregamento com `DataTableSkeleton`/`InlineLoading` e estados vazios distintos para lista sem cadastros, busca sem resultados e ordem não encontrada
- Identificadores AFL Code, OC, OS, OS FAM entrega, OS FAM instalação, Site ID e End ID no cadastro
- AFL Code, OC, OS, Site ID e End ID visíveis na tabela
- Criação e edição em modal com seções, rolagem interna, validação dos campos obrigatórios e foco no primeiro campo inválido
- Exclusão com modal de confirmação no estilo `danger`
- Notificações de sucesso/erro, avisos e confirmação de ações
- Layout responsivo em Grid 2x do Carbon, com tokens de cor, espaçamento e tipografia, tema `g10` e fontes IBM Plex Sans e IBM Plex Mono

## Observações

- **Persistência:** em produção, cada campo é gravado em sua própria coluna na aba `Ordens` (valores simples de texto/número). As colunas `anexos`, `comentarios` e `documentosObrigatorios` guardam somente metadados em JSON; o conteúdo dos arquivos fica no Google Drive. Nada é persistido no navegador/celular.
- **Comentários:** o autor é sempre o e-mail da conta Google logada, obtido no servidor com `Session.getActiveUser().getEmail()` (normalizado em minúsculas) e ignorando qualquer autor enviado pelo cliente. O texto aceita até 2.000 caracteres. Comentários são exibidos do mais recente para o mais antigo e podem ser removidos na própria seção. Para que o e-mail seja identificado, a implantação precisa exigir login com conta Google (configuração atual `access: ANYONE`, “Qualquer pessoa com conta Google”; não use `ANYONE_ANONYMOUS`) e o Apps Script deve conseguir ler o usuário ativo; se o e-mail não estiver disponível ou for ocultado por política da conta, o formulário exibe um aviso e não permite comentar. No modo local de desenvolvimento é usado o e-mail simulado `usuario.local@afl.com.br`.
- **Documentos obrigatórios e conclusão da OS:** o checklist fica em `documentosObrigatorios`, com título único (até 120 caracteres) e um arquivo por campo. A regra é aplicada no front-end (modal de cadastro/edição e seção Documentos para conclusão) e no back-end (`Orders.gs` e `RequiredDocuments.gs`). Criar uma ordem diretamente como `Concluída` é rejeitado; atualizar para `Concluída` exige pelo menos um documento obrigatório e todos com arquivo; após concluída, adicionar, remover, substituir arquivo ou remover o campo é bloqueado até a OS ser reaberta. Anexos complementares continuam opcionais e editáveis em qualquer status. O campo `anexos` não é mais usado como critério de conclusão.
- **Anexos e arquivos:** os arquivos de anexos complementares e dos documentos obrigatórios são salvos na mesma pasta do Google Drive chamada **“AFL — Anexos das Ordens de Serviço”**, criada automaticamente no primeiro envio (o ID fica em `ATTACHMENT_FOLDER_ID` nas propriedades do script). São aceitos PDF, PNG, JPG, WEBP, DOC, DOCX, XLS, XLSX, CSV e TXT, com limite de **5 MB por arquivo**. O script tenta compartilhar cada arquivo como “qualquer pessoa com o link” para permitir a abertura pelo app; se a política do domínio bloquear, o arquivo é salvo mesmo assim. Ao remover um anexo, substituir/remover um documento obrigatório ou excluir a ordem, os arquivos correspondentes vão para a lixeira do Drive. O escopo `drive.file` foi adicionado em `appsscript.json`: após o `clasp push`, reautorize a aplicação e publique uma nova versão da implantação.
- **Permissão:** com `executeAs: USER_DEPLOYING`, o script roda com a conta do publicador e acessa a planilha e os anexos no Drive mesmo que o visitante não tenha permissão neles. Com `access: ANYONE`, qualquer pessoa autenticada com conta Google pode usar o app e gravar dados. Restrinja a implantação para `DOMAIN` se os dados forem internos; não use `ANYONE_ANONYMOUS`, pois o autor dos comentários depende do e-mail do usuário logado. Não há autenticação própria além do login Google exigido pela implantação.
- **Cotas:** o Apps Script tem quotas diárias de execução e de tempo por chamada. Para muitos usuários simultâneos, considere paginação e/ou outro backend.
- **Escala:** `getServiceOrders()` lê a aba inteira a cada listagem. Para milhares de linhas, adicione paginação/filtros no servidor.
- **Tamanho:** o HTML único gerado tem cerca de 1,7 MB (265 kB gzip), dentro dos limites do Apps Script.
- **Tipografia:** o IBM Plex Sans e o IBM Plex Mono são carregados do CDN oficial da IBM (configuração `$use-akamai-cdn` do Carbon), permitido dentro do iframe do `HtmlService`.
- **Rollup WASM:** `web/package.json` fixa `rollup` para `@rollup/wasm-node` via `overrides`. Isso contorna bloqueios de política do Windows ao binário nativo `.node` e não altera o comportamento do build. Em outro sistema operacional você pode remover o bloco `overrides`.
