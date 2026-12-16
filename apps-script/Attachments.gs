/**
 * Ordens de Serviço — anexos armazenados no Google Drive.
 */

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
