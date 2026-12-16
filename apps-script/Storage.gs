/**
 * Ordens de Serviço — acesso à planilha e (de)serialização das linhas.
 */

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
    40, 40, 40,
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

function findRowIndexByColumnValue_(sheet, columnName, value) {
  if (!value) return -1;

  var values = sheet.getDataRange().getValues();
  if (!values.length) return -1;

  var columnIndex = values[0].map(String).indexOf(columnName);
  if (columnIndex < 0) return -1;

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][columnIndex]) === String(value)) return i + 1;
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
  order.documentosObrigatorios = parseRequiredDocuments_(order.documentosObrigatorios);
  return order;
}

function cellToString_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  if (value === null || value === undefined) return '';
  return String(value);
}

function orderToRow_(record) {
  return HEADERS.map(function (header) {
    if (header === 'anexos') return JSON.stringify(record.anexos || []);
    if (header === 'comentarios') return JSON.stringify(record.comentarios || []);
    if (header === 'documentosObrigatorios') {
      return JSON.stringify(record.documentosObrigatorios || []);
    }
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

function attachmentFromObject_(item) {
  var id = trim_(item && item.id);
  if (!id) return null;

  return {
    id: id,
    nome: trim_(item.nome) || 'Anexo',
    tipo: trim_(item.tipo) || 'application/octet-stream',
    tamanho: Number(item.tamanho) || 0,
    url: trim_(item.url),
    criadoEm: trim_(item.criadoEm),
  };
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
      var attachment = attachmentFromObject_(parsed[i]);
      if (attachment) attachments.push(attachment);
    }
    return attachments;
  } catch (error) {
    return [];
  }
}

function parseRequiredDocuments_(value) {
  if (Array.isArray(value)) return value;

  var text = trim_(value);
  if (!text) return [];

  try {
    var parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];

    var documents = [];
    for (var i = 0; i < parsed.length; i++) {
      var item = parsed[i] || {};
      var id = trim_(item.id);
      var titulo = trim_(item.titulo);
      if (!id || !titulo) continue;

      documents.push({
        id: id,
        titulo: titulo,
        criadoEm: trim_(item.criadoEm),
        arquivo:
          item.arquivo && typeof item.arquivo === 'object'
            ? attachmentFromObject_(item.arquivo)
            : null,
      });
    }
    return documents;
  } catch (error) {
    return [];
  }
}
