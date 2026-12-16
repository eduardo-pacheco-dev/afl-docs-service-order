/**
 * Ordens de Serviço — ponto de entrada da aplicação no Google Apps Script
 *
 * - Interface: index.html (gerado por `npm run build` em web/)
 * - Dados: Google Sheets
 * - Comunicação: google.script.run (sem CORS, sem URL externa)
 *
 * Implantação:
 *   1. No editor do Apps Script, execute configurarPlanilha() uma vez.
 *   2. Implantar > Nova implantação > App da Web
 *        Executar como: Eu
 *        Quem tem acesso: Qualquer pessoa
 *   3. Abra a URL publicada (/exec).
 */

var SHEET_NAME = 'Ordens';

var HEADERS = [
  'id',
  'numeroOS',
  'cliente',
  'vendor',
  'descricao',
  'status',
  'prioridade',
  'responsavel',
  'dataAbertura',
  'dataPrevista',
  'dataConclusao',
  'valor',
  'observacoes',
  'criadoEm',
  'atualizadoEm',
  'aflCode',
  'oc',
  'os',
  'osFamEntrega',
  'osFamInstalacao',
  'siteId',
  'endId',
  'anexos',
  'comentarios',
  'documentosObrigatorios',
  'tokenUploadExterno',
];

var STATUS_VALUES = ['Aberta', 'Em andamento', 'Aguardando peças', 'Concluída', 'Cancelada'];
var PRIORITY_VALUES = ['Baixa', 'Média', 'Alta', 'Urgente'];

/**
 * Entrega a interface React (HTML único com CSS e JS embutidos).
 * @return {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('AFL · Ordens de Serviço')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* -------------------------------------------------------------------------- */
/* Funções públicas chamadas pelo front-end via google.script.run             */
/* -------------------------------------------------------------------------- */

function getServiceOrders() {
  return listOrders_();
}

function createServiceOrder(input) {
  return createOrder_(input);
}

function updateServiceOrder(id, input) {
  return updateOrder_(id, input);
}

function deleteServiceOrder(id) {
  return deleteOrder_(id);
}

function uploadServiceOrderAttachment(orderId, file) {
  return uploadAttachment_(orderId, file);
}

function deleteServiceOrderAttachment(orderId, attachmentId) {
  return deleteAttachment_(orderId, attachmentId);
}

function getCurrentUserEmail() {
  return currentUserEmail_();
}

function addServiceOrderComment(orderId, comment) {
  return addComment_(orderId, comment);
}

function deleteServiceOrderComment(orderId, commentId) {
  return deleteComment_(orderId, commentId);
}

function addServiceOrderRequiredDocument(orderId, document) {
  return addRequiredDocument_(orderId, document);
}

function uploadServiceOrderRequiredDocumentFile(orderId, documentId, file) {
  return uploadRequiredDocumentFile_(orderId, documentId, file);
}

function deleteServiceOrderRequiredDocument(orderId, documentId) {
  return deleteRequiredDocument_(orderId, documentId);
}

function getServiceOrderUploadLink(orderId, regenerate) {
  return getOrCreateUploadLink_(orderId, regenerate);
}

function getServiceOrderUploadRequest(token) {
  return getUploadRequestByToken_(token);
}

function uploadServiceOrderRequiredDocumentFileByToken(token, documentId, file) {
  return uploadRequiredDocumentFileByToken_(token, documentId, file);
}

/* -------------------------------------------------------------------------- */
/* Configuração                                                               */
/* -------------------------------------------------------------------------- */

function configurarPlanilha(spreadsheetId) {
  var props = PropertiesService.getScriptProperties();
  var spreadsheet = spreadsheetId
    ? SpreadsheetApp.openById(spreadsheetId)
    : SpreadsheetApp.create('Ordens de Serviço — AFL');

  props.setProperty('SPREADSHEET_ID', spreadsheet.getId());
  ensureSheet_(spreadsheet);

  Logger.log('Planilha configurada: ' + spreadsheet.getUrl());
  return spreadsheet.getUrl();
}
