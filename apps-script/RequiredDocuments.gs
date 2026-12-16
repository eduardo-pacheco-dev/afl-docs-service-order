/**
 * Ordens de Serviço — documentos obrigatórios com título e arquivo no Drive.
 */

function completionRequirementError_(documents) {
  if (!documents || !documents.length) {
    return 'Para concluir a OS, adicione ao menos um documento obrigatório na seção Documentos para conclusão.';
  }

  var pending = 0;
  for (var i = 0; i < documents.length; i++) {
    if (!documents[i].arquivo || !documents[i].arquivo.id) pending++;
  }

  if (pending > 0) {
    return (
      'Para concluir a OS, envie o arquivo de ' +
      pending +
      ' documento' +
      (pending === 1 ? '' : 's') +
      ' obrigatório' +
      (pending === 1 ? '' : 's') +
      '.'
    );
  }

  return null;
}

function addRequiredDocument_(orderId, input) {
  if (!orderId) throw new Error('Informe o id da ordem.');

  var titulo = trim_(input && input.titulo);
  if (!titulo) throw new Error('Informe o título do documento.');
  if (titulo.length > 120) throw new Error('O título deve ter no máximo 120 caracteres.');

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
    if (current.status === 'Concluída') {
      throw new Error('Reabra a OS para alterar os documentos obrigatórios.');
    }

    var documents = current.documentosObrigatorios || [];
    for (var i = 0; i < documents.length; i++) {
      if (trim_(documents[i].titulo).toLowerCase() === titulo.toLowerCase()) {
        throw new Error('Já existe um documento obrigatório com este título.');
      }
    }

    var now = new Date().toISOString();
    var document = {
      id: Utilities.getUuid(),
      titulo: titulo,
      criadoEm: now,
      arquivo: null,
    };

    var record = current;
    record.documentosObrigatorios = documents.concat([document]);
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

function uploadRequiredDocumentFile_(orderId, documentId, file) {
  if (!orderId) throw new Error('Informe o id da ordem.');
  if (!documentId) throw new Error('Informe o id do documento.');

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
    if (current.status === 'Concluída') {
      throw new Error('Reabra a OS para alterar os documentos obrigatórios.');
    }

    return uploadRequiredDocumentFileAtRow_(sheet, rowIndex, current, documentId, file);
  } finally {
    lock.releaseLock();
  }
}

function uploadRequiredDocumentFileAtRow_(sheet, rowIndex, current, documentId, file) {
  var validated = validateAttachmentInput_(file);
  var documents = current.documentosObrigatorios || [];
  var targetIndex = -1;

  for (var i = 0; i < documents.length; i++) {
    if (String(documents[i].id) === String(documentId)) {
      targetIndex = i;
      break;
    }
  }
  if (targetIndex < 0) throw new Error('Documento obrigatório não encontrado.');

  var folder = getAttachmentFolder_();
  var driveFile = folder.createFile(
    Utilities.newBlob(validated.bytes, validated.tipo, validated.nome)
  );
  try {
    driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (sharingError) {
    // Mantém o arquivo salvo mesmo se a política do domínio bloquear o link.
  }

  var now = new Date().toISOString();
  var arquivo = {
    id: driveFile.getId(),
    nome: validated.nome,
    tipo: validated.tipo,
    tamanho: validated.bytes.length,
    url: driveFile.getUrl(),
    criadoEm: now,
  };

  var previousFile = documents[targetIndex].arquivo;
  var updatedDocuments = documents.map(function (document, index) {
    return index === targetIndex ? Object.assign({}, document, { arquivo: arquivo }) : document;
  });

  var record = current;
  record.documentosObrigatorios = updatedDocuments;
  record.atualizadoEm = now;

  try {
    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);
  } catch (writeError) {
    try {
      driveFile.setTrashed(true);
    } catch (trashError) {
      // Ignora falha ao limpar o arquivo recém-criado.
    }
    throw writeError;
  }

  if (previousFile && previousFile.id) trashAttachmentFiles_([previousFile]);
  return record;
}
function deleteRequiredDocument_(orderId, documentId) {
  if (!orderId) throw new Error('Informe o id da ordem.');
  if (!documentId) throw new Error('Informe o id do documento.');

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
    if (current.status === 'Concluída') {
      throw new Error('Reabra a OS para alterar os documentos obrigatórios.');
    }

    var documents = current.documentosObrigatorios || [];
    var remaining = [];
    var target = null;
    for (var i = 0; i < documents.length; i++) {
      if (String(documents[i].id) === String(documentId)) target = documents[i];
      else remaining.push(documents[i]);
    }
    if (!target) throw new Error('Documento obrigatório não encontrado.');

    var record = current;
    record.documentosObrigatorios = remaining;
    record.atualizadoEm = new Date().toISOString();

    sheet
      .getRange(rowIndex, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([orderToRow_(record)]);

    if (target.arquivo && target.arquivo.id) trashAttachmentFiles_([target.arquivo]);
    return record;
  } finally {
    lock.releaseLock();
  }
}
