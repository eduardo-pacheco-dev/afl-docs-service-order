/**
 * Ordens de Serviço — link externo para upload dos documentos obrigatórios.
 */

function toUploadRequestView_(order) {
  return {
    numeroOS: order.numeroOS,
    cliente: order.cliente,
    vendor: order.vendor,
    status: order.status,
    documentosObrigatorios: order.documentosObrigatorios || [],
  };
}

function buildUploadUrl_(token) {
  var props = PropertiesService.getScriptProperties();
  var base = trim_(props.getProperty('UPLOAD_LINK_BASE_URL'));
  if (!base) base = ScriptApp.getService().getUrl();
  if (!base) {
    throw new Error(
      'Não foi possível obter a URL publicada do Apps Script. Publique o app da Web e tente novamente.'
    );
  }
  return String(base).split('#')[0] + '#/upload/' + token;
}

function findUploadOrderRow_(sheet, token) {
  var cleanToken = trim_(token);
  if (!cleanToken) return -1;
  return findRowIndexByColumnValue_(sheet, 'tokenUploadExterno', cleanToken);
}

function getOrCreateUploadLink_(orderId, regenerate) {
  if (!orderId) throw new Error('Informe o id da ordem.');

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
    var token = regenerate ? '' : trim_(current.tokenUploadExterno);

    if (!token) {
      token = Utilities.getUuid().replace(/-/g, '');
      var record = current;
      record.tokenUploadExterno = token;
      record.atualizadoEm = new Date().toISOString();

      sheet
        .getRange(rowIndex, 1, 1, HEADERS.length)
        .setNumberFormat('@')
        .setValues([orderToRow_(record)]);
    }

    return { token: token, url: buildUploadUrl_(token) };
  } finally {
    lock.releaseLock();
  }
}

function getUploadRequestByToken_(token) {
  var sheet = getSheet_();
  var rowIndex = findUploadOrderRow_(sheet, token);
  if (rowIndex < 0) throw new Error('Link de upload inválido ou expirado.');

  var order = rowToOrder_(
    HEADERS,
    sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
  );
  return toUploadRequestView_(order);
}

function uploadRequiredDocumentFileByToken_(token, documentId, file) {
  if (!documentId) throw new Error('Informe o id do documento.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var sheet = getSheet_();
    var rowIndex = findUploadOrderRow_(sheet, token);
    if (rowIndex < 0) throw new Error('Link de upload inválido ou expirado.');

    var current = rowToOrder_(
      HEADERS,
      sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]
    );
    if (current.status === 'Concluída') {
      throw new Error('Esta OS já foi concluída e não aceita novos arquivos.');
    }

    var record = uploadRequiredDocumentFileAtRow_(
      sheet,
      rowIndex,
      current,
      documentId,
      file
    );
    return toUploadRequestView_(record);
  } finally {
    lock.releaseLock();
  }
}
