/**
 * Ordens de Serviço — operações de CRUD na planilha.
 */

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

    if (sanitized.status === 'Concluída') {
      throw new Error(
        'Para criar uma OS concluída, primeiro crie a ordem, adicione os documentos obrigatórios e depois altere o status.'
      );
    }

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
      documentosObrigatorios: [],
      tokenUploadExterno: '',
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

    if (sanitized.status === 'Concluída') {
      var completionError = completionRequirementError_(current.documentosObrigatorios || []);
      if (completionError) throw new Error(completionError);
    }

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
      documentosObrigatorios: current.documentosObrigatorios || [],
      tokenUploadExterno: current.tokenUploadExterno || '',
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
    var documents = current.documentosObrigatorios || [];
    for (var i = 0; i < documents.length; i++) {
      if (documents[i].arquivo) trashAttachmentFiles_([documents[i].arquivo]);
    }

    sheet.deleteRow(rowIndex);
    return { id: String(id) };
  } finally {
    lock.releaseLock();
  }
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
