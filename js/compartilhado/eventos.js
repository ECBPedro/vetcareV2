// Barramento de eventos interno (Etapa 1): quem publica não conhece quem assina.
// Ex.: o Prontuário publica "ProntuarioAcessado" e a Auditoria registra, sem um depender do outro.
const assinantes = new Map();

export function assinar(tipo, funcao) {
  if (!assinantes.has(tipo)) assinantes.set(tipo, []);
  assinantes.get(tipo).push(funcao);
}

export function publicar(tipo, dados) {
  for (const funcao of assinantes.get(tipo) ?? []) {
    try {
      funcao({ tipo, dados, em: new Date().toISOString() });
    } catch (erro) {                                   // uma falha de quem assina não derruba quem publica
      console.error(`Falha ao tratar o evento ${tipo}`, erro);
    }
  }
}
