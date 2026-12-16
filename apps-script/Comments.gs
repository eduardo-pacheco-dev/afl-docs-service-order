/**
 * Ordens de Serviço — comentários persistidos como JSON na coluna comentarios.
 */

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
