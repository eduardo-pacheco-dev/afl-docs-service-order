/**
 * Ordens de Serviço — aplicação completa no Google Apps Script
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

/* -------------------------------------------------------------------------- */
/* Configuração                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Cria (ou vincula) a planilha de ordens de serviço e guarda o ID nas
 * propriedades do script. Sem argumento, cria uma nova planilha.
 * @param {string=} spreadsheetId ID de uma planilha existente.
 * @return {string} URL da planilha configurada.
 */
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

/* -------------------------------------------------------------------------- */
/* Operações                                                                  */
/* -------------------------------------------------------------------------- */

function listOrders_() {
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (header) {
    return String(header);
  });

  var orders = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    var order = rowToOrder_(headers, row);
    if (order.id) orders.push(order);
  }

  orders.sort(function (a, b) {
    return String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''));
  });

  return orders;
}

function createOrder_(input) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var now = new Date().toISOString();
    var sanitized = sanitizeOrder_(input || {});

    var record = {
      id: Utilities.getUuid(),
      numeroOS: sanitized.numeroOS || nextNumeroOS_(sheet),
      cliente: sanitized.cliente,
      vendor: sanitized.vendor,
      descricao: sanitized.descricao,
      status: sanitized.status,
      prioridade: sanitized.prioridade,
      responsavel: sanitized.responsavel,
      dataAbertura: sanitized.dataAbertura,
      dataPrevista: sanitized.dataPrevista,
      dataConclusao: sanitized.dataConclusao,
      valor: sanitized.valor,
      observacoes: sanitized.observacoes,
      criadoEm: now,
      atualizadoEm: now,
      aflCode: sanitized.aflCode,
      oc: sanitized.oc,
      os: sanitized.os,
      osFamEntrega: sanitized.osFamEntrega,
      osFamInstalacao: sanitized.osFamInstalacao,
      siteId: sanitized.siteId,
      endId: sanitized.endId,
    };

    if (record.status === 'Concluída' && !record.dataConclusao) {
      record.dataConclusao = todayIso_();
    }

    sheet.appendRow(
      HEADERS.map(function (header) {
        return record[header];
      })
    );

    return record;
  } finally {
    lock.releaseLock();
  }
}

function updateOrder_(id, input) {
  if (!id) throw new Error('Informe o id da ordem.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, id);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    var sanitized = sanitizeOrder_(input || {});

    var record = {
      id: String(id),
      numeroOS: sanitized.numeroOS || current.numeroOS || nextNumeroOS_(sheet),
      cliente: sanitized.cliente,
      vendor: sanitized.vendor,
      descricao: sanitized.descricao,
      status: sanitized.status,
      prioridade: sanitized.prioridade,
      responsavel: sanitized.responsavel,
      dataAbertura: sanitized.dataAbertura || current.dataAbertura || todayIso_(),
      dataPrevista: sanitized.dataPrevista,
      dataConclusao: sanitized.dataConclusao,
      valor: sanitized.valor,
      observacoes: sanitized.observacoes,
      criadoEm: current.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      aflCode: sanitized.aflCode,
      oc: sanitized.oc,
      os: sanitized.os,
      osFamEntrega: sanitized.osFamEntrega,
      osFamInstalacao: sanitized.osFamInstalacao,
      siteId: sanitized.siteId,
      endId: sanitized.endId,
    };

    if (record.status === 'Concluída' && !record.dataConclusao) {
      record.dataConclusao = todayIso_();
    }

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([
        HEADERS.map(function (header) {
          return record[header];
        }),
      ]);

    return record;
  } finally {
    lock.releaseLock();
  }
}

function deleteOrder_(id) {
  if (!id) throw new Error('Informe o id da ordem.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, id);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');
    sheet.deleteRow(rowIndex);
    return { id: String(id) };
  } finally {
    lock.releaseLock();
  }
}

/* -------------------------------------------------------------------------- */
/* Planilha e utilitários                                                     */
/* -------------------------------------------------------------------------- */

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);

  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  throw new Error(
    'Planilha não configurada. Execute configurarPlanilha() no editor do Apps Script.'
  );
}

function getSheet_() {
  var spreadsheet = getSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) return ensureSheet_(spreadsheet);

  var lastColumn = sheet.getLastColumn();
  var currentHeaders =
    lastColumn > 0 ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0] : [];
  var headersMatch =
    currentHeaders.length === HEADERS.length &&
    HEADERS.every(function (header, index) {
      return String(currentHeaders[index]) === header;
    });

  if (!headersMatch) ensureSheet_(spreadsheet);

  return sheet;
}

function ensureSheet_(spreadsheet) {
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

  sheet
    .getRange(1, 1, 1, HEADERS.length)
    .setValues([HEADERS])
    .setFontWeight('bold')
    .setBackground('#e0e0e0')
    .setNumberFormat('@');

  sheet.setFrozenRows(1);

  if (sheet.getMaxRows() > 1) {
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, HEADERS.length).setNumberFormat('@');
  }

  var widths = [36, 16, 24, 24, 44, 18, 12, 22, 14, 14, 14, 12, 40, 22, 22, 16, 16, 16, 18, 18, 18, 18];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i] * 7);
  }

  return sheet;
}

function findRowIndex_(sheet, id) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) return i + 1;
  }
  return -1;
}

function nextNumeroOS_(sheet) {
  var year = new Date().getFullYear();
  var values = sheet.getDataRange().getValues();
  var max = 0;

  for (var i = 1; i < values.length; i++) {
    var match = /^OS-(\d{4})-(\d+)$/.exec(String(values[i][1] || ''));
    if (match && Number(match[1]) === year) {
      max = Math.max(max, Number(match[2]));
    }
  }

  return 'OS-' + year + '-' + String(max + 1).padStart(4, '0');
}

function rowToOrder_(headers, row) {
  var order = {};
  for (var i = 0; i < headers.length; i++) {
    order[headers[i]] = cellToString_(row[i]);
  }
  return order;
}

function cellToString_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  if (value === null || value === undefined) return '';
  return String(value);
}

function sanitizeOrder_(input) {
  var status = trim_(input.status);
  var prioridade = trim_(input.prioridade);

  return {
    numeroOS: trim_(input.numeroOS),
    cliente: required_(input.cliente, 'o cliente'),
    vendor: required_(input.vendor, 'o vendor'),
    descricao: required_(input.descricao, 'a descrição do serviço'),
    status: STATUS_VALUES.indexOf(status) >= 0 ? status : 'Aberta',
    prioridade: PRIORITY_VALUES.indexOf(prioridade) >= 0 ? prioridade : 'Média',
    responsavel: trim_(input.responsavel),
    dataAbertura: dateValue_(input.dataAbertura) || todayIso_(),
    dataPrevista: dateValue_(input.dataPrevista),
    dataConclusao: dateValue_(input.dataConclusao),
    valor: moneyValue_(input.valor),
    observacoes: trim_(input.observacoes),
    aflCode: trim_(input.aflCode),
    oc: trim_(input.oc),
    os: trim_(input.os),
    osFamEntrega: trim_(input.osFamEntrega),
    osFamInstalacao: trim_(input.osFamInstalacao),
    siteId: trim_(input.siteId),
    endId: trim_(input.endId),
  };
}

function required_(value, label) {
  var text = trim_(value);
  if (!text) throw new Error('Informe ' + label + '.');
  return text;
}

function trim_(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

function dateValue_(value) {
  var text = trim_(value);
  if (!text) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error('Data inválida: "' + text + '". Use o formato AAAA-MM-DD.');
  }
  return text;
}

function moneyValue_(value) {
  var text = String(value === null || value === undefined ? '' : value)
    .replace(/\s/g, '')
    .replace(',', '.');
  if (!text) return '';

  var number = Number(text);
  if (isNaN(number) || number < 0) throw new Error('Valor inválido: ' + value);
  return number.toFixed(2);
}

function todayIso_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}
