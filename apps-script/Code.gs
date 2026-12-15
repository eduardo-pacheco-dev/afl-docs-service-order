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
  'anexos',
  'comentarios',
];

var STATUS_VALUES = ['Aberta', 'Em andamento', 'Aguardando peças', 'Concluída', 'Cancelada'];
var PRIORITY_VALUES = ['Baixa', 'Média', 'Alta', 'Urgente'];

var ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
var ATTACHMENT_FOLDER_NAME = 'AFL — Anexos das Ordens de Serviço';
var ATTACHMENT_ALLOWED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
];
var ATTACHMENT_ALLOWED_EXTENSIONS = [
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
];
var ATTACHMENT_MIME_BY_EXTENSION = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
};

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

function addServiceOrderComment(orderId, comment) {
  return addComment_(orderId, comment);
}

function deleteServiceOrderComment(orderId, commentId) {
  return deleteComment_(orderId, commentId);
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
      anexos: [],
      comentarios: [],
    };

    if (record.status === 'Concluída' && !record.dataConclusao) {
      record.dataConclusao = todayIso_();
    }

    sheet.appendRow(orderToRow_(record));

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
      anexos: current.anexos || [],
      comentarios: current.comentarios || [],
    };

    if (record.status === 'Concluída' && !record.dataConclusao) {
      record.dataConclusao = todayIso_();
    }

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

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

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    trashAttachmentFiles_(current.anexos || []);

    sheet.deleteRow(rowIndex);
    return { id: String(id) };
  } finally {
    lock.releaseLock();
  }
}

function uploadAttachment_(orderId, file) {
  if (!orderId) throw new Error('Informe o id da ordem.');

  var validated = validateAttachmentInput_(file);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, orderId);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );

    var folder = getAttachmentFolder_();
    var driveFile = folder.createFile(
      Utilities.newBlob(validated.bytes, validated.tipo, validated.nome)
    );
    try {
      driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (sharingError) {
      // Mantém o anexo salvo mesmo se a política do domínio bloquear o
      // compartilhamento por link.
    }

    var now = new Date().toISOString();
    var attachment = {
      id: driveFile.getId(),
      nome: validated.nome,
      tipo: validated.tipo,
      tamanho: validated.bytes.length,
      url: driveFile.getUrl(),
      criadoEm: now,
    };

    var record = current;
    record.anexos = (current.anexos || []).concat([attachment]);
    record.atualizadoEm = now;

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

    return record;
  } finally {
    lock.releaseLock();
  }
}

function deleteAttachment_(orderId, attachmentId) {
  if (!orderId) throw new Error('Informe o id da ordem.');
  if (!attachmentId) throw new Error('Informe o id do anexo.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, orderId);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    var attachments = current.anexos || [];
    var remaining = [];
    var target = null;

    for (var i = 0; i < attachments.length; i++) {
      if (String(attachments[i].id) === String(attachmentId)) target = attachments[i];
      else remaining.push(attachments[i]);
    }

    if (!target) throw new Error('Anexo não encontrado.');

    trashAttachmentFiles_([target]);

    var record = current;
    record.anexos = remaining;
    record.atualizadoEm = new Date().toISOString();

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

    return record;
  } finally {
    lock.releaseLock();
  }
}

/* -------------------------------------------------------------------------- */
/* Comentários                                                                */
/* -------------------------------------------------------------------------- */

function addComment_(orderId, input) {
  if (!orderId) throw new Error('Informe o id da ordem.');

  var autor = trim_(input && input.autor);
  var texto = trim_(input && input.texto);
  if (!autor) throw new Error('Informe o autor do comentário.');
  if (!texto) throw new Error('Escreva um comentário.');
  if (autor.length > 120) throw new Error('O nome do autor deve ter no máximo 120 caracteres.');
  if (texto.length > 2000) throw new Error('O comentário deve ter no máximo 2000 caracteres.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, orderId);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    var now = new Date().toISOString();
    var comment = {
      id: Utilities.getUuid(),
      autor: autor,
      texto: texto,
      criadoEm: now,
    };

    var record = current;
    record.comentarios = (current.comentarios || []).concat([comment]);
    record.atualizadoEm = now;

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

    return record;
  } finally {
    lock.releaseLock();
  }
}

function deleteComment_(orderId, commentId) {
  if (!orderId) throw new Error('Informe o id da ordem.');
  if (!commentId) throw new Error('Informe o id do comentário.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findRowIndex_(sheet, orderId);
    if (rowIndex < 0) throw new Error('Ordem de serviço não encontrada.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    var comments = current.comentarios || [];
    var remaining = [];
    var found = false;

    for (var i = 0; i < comments.length; i++) {
      if (String(comments[i].id) === String(commentId)) found = true;
      else remaining.push(comments[i]);
    }

    if (!found) throw new Error('Comentário não encontrado.');

    var record = current;
    record.comentarios = remaining;
    record.atualizadoEm = new Date().toISOString();

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

    return record;
  } finally {
    lock.releaseLock();
  }
}

/* -------------------------------------------------------------------------- */
/* Anexos (Google Drive)                                                      */
/* -------------------------------------------------------------------------- */

function orderToRow_(record) {
  return HEADERS.map(function (header) {
    if (header === 'anexos') return JSON.stringify(record.anexos || []);
    if (header === 'comentarios') return JSON.stringify(record.comentarios || []);
    var value = record[header];
    return value === null || value === undefined ? '' : value;
  });
}

function parseComments_(value) {
  if (Array.isArray(value)) return value;

  var text = trim_(value);
  if (!text) return [];

  try {
    var parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];

    var comments = [];
    for (var i = 0; i < parsed.length; i++) {
      var item = parsed[i] || {};
      var id = trim_(item.id);
      var texto = trim_(item.texto);
      if (!id || !texto) continue;
      comments.push({
        id: id,
        autor: trim_(item.autor) || 'Anônimo',
        texto: texto,
        criadoEm: trim_(item.criadoEm),
      });
    }
    return comments;
  } catch (error) {
    return [];
  }
}

function parseAttachments_(value) {
  if (Array.isArray(value)) return value;

  var text = trim_(value);
  if (!text) return [];

  try {
    var parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];

    var attachments = [];
    for (var i = 0; i < parsed.length; i++) {
      var item = parsed[i] || {};
      var id = trim_(item.id);
      if (!id) continue;
      attachments.push({
        id: id,
        nome: trim_(item.nome) || 'Anexo',
        tipo: trim_(item.tipo) || 'application/octet-stream',
        tamanho: Number(item.tamanho) || 0,
        url: trim_(item.url),
        criadoEm: trim_(item.criadoEm),
      });
    }
    return attachments;
  } catch (error) {
    return [];
  }
}

function trashAttachmentFiles_(attachments) {
  for (var i = 0; i < attachments.length; i++) {
    try {
      DriveApp.getFileById(String(attachments[i].id)).setTrashed(true);
    } catch (error) {
      // O arquivo pode já ter sido removido do Drive.
    }
  }
}

function getAttachmentFolder_() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('ATTACHMENT_FOLDER_ID');

  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (error) {
      // Pasta removida ou sem acesso: cria uma nova abaixo.
    }
  }

  var folder = DriveApp.createFolder(ATTACHMENT_FOLDER_NAME);
  props.setProperty('ATTACHMENT_FOLDER_ID', folder.getId());
  return folder;
}

function validateAttachmentInput_(file) {
  if (!file || typeof file !== 'object') throw new Error('Arquivo inválido.');

  var nome = sanitizeAttachmentFileName_(file.nome);
  var extension = attachmentExtension_(nome);
  var tipo = trim_(file.tipo).toLowerCase();

  if (
    ATTACHMENT_ALLOWED_EXTENSIONS.indexOf(extension) < 0 &&
    ATTACHMENT_ALLOWED_TYPES.indexOf(tipo) < 0
  ) {
    throw new Error('Tipo de arquivo não permitido: ' + nome + '.');
  }

  var base64 = String(file.conteudoBase64 || '')
    .replace(/^data:[^,]*,/, '')
    .replace(/\s/g, '');

  if (!base64) throw new Error('Arquivo vazio: ' + nome + '.');

  var bytes;
  try {
    bytes = Utilities.base64Decode(base64);
  } catch (error) {
    throw new Error('Não foi possível ler o arquivo ' + nome + '.');
  }

  if (!bytes || !bytes.length) throw new Error('Arquivo vazio: ' + nome + '.');
  if (bytes.length > ATTACHMENT_MAX_BYTES) {
    throw new Error('O arquivo ' + nome + ' excede o limite de 5 MB.');
  }

  return {
    nome: nome,
    tipo: attachmentMime_(nome, tipo),
    bytes: bytes,
  };
}

function sanitizeAttachmentFileName_(value) {
  var name = trim_(value).replace(/[\\/\x00-\x1f\x7f]/g, '_');
  if (!name) throw new Error('Informe o nome do arquivo.');
  return name.slice(0, 180);
}

function attachmentExtension_(name) {
  var text = trim_(name);
  var dot = text.lastIndexOf('.');
  return dot >= 0 ? text.slice(dot + 1).toLowerCase() : '';
}

function attachmentMime_(name, informedType) {
  if (informedType && informedType !== 'application/octet-stream') return informedType;
  return ATTACHMENT_MIME_BY_EXTENSION[attachmentExtension_(name)] || 'application/octet-stream';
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

  var widths = [
    36, 16, 24, 24, 44, 18, 12, 22, 14, 14, 14, 12, 40, 22, 22, 16, 16, 16, 18, 18, 18, 18, 40,
    40,
  ];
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
  order.anexos = parseAttachments_(order.anexos);
  order.comentarios = parseComments_(order.comentarios);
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
