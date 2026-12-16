/**
 * Ordens de Serviço — utilitários de texto, datas e valores.
 */

function trim_(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

function required_(value, label) {
  var text = trim_(value);
  if (!text) throw new Error('Informe ' + label + '.');
  return text;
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

function currentUserEmail_() {
  try {
    return trim_(Session.getActiveUser().getEmail()).toLowerCase();
  } catch (error) {
    return '';
  }
}
