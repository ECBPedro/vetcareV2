// Controller do módulo Auditoria (só o Administrador consulta a trilha).
import { consultarTrilha as consultar } from "../../modulos/auditoria/index.js";
import { executar } from "../executar.js";

export const consultarTrilha = () => executar("auditoria:consultar", () => consultar());
