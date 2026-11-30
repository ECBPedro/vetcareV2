// Datas no formato brasileiro (dd/mm/aaaa) para DIGITAR nas telas.
// Por dentro o sistema continua usando "AAAA-MM-DD"; estas funções só fazem a conversão.

// Vai colocando as barras enquanto a pessoa digita: "25122026" -> "25/12/2026".
export function aplicarMascara(texto) {
  const digitos = String(texto ?? "").replace(/\D/g, "").slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

// "25/12/2026" -> "2026-12-25". Devolve null se não for uma data de verdade (ex.: 31/02/2026).
export function brParaIso(texto) {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(texto ?? "").trim());
  if (!partes) return null;
  const [, dia, mes, ano] = partes;
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
  const existe = data.getFullYear() === Number(ano) && data.getMonth() === Number(mes) - 1 && data.getDate() === Number(dia);
  return existe ? `${ano}-${mes}-${dia}` : null;
}
