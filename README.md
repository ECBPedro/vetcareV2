# VetCare

Sistema de gestão para clínica veterinária (Trabalho Final – Engenharia de Software 1, UFBA).
Feito só com **HTML, CSS e JavaScript** (sem servidor e sem banco de dados). Estilo arquitetural: **monolito modular**.

## Requisitos implementados:

| REQ | Requisito | Onde está |
|---|---|---|
| 01 | Manter Usuário | `paginas/usuarios.html` (perfil Administrador) |
| 02 | Autenticar Usuário | `index.html`, `js/api/controllers/auth.controller.js` |
| 04 | Manter Tutor | `paginas/tutores-animais.html` (perfil Recepcionista) |
| 05 | Manter Animal | `paginas/tutores-animais.html` |
| 06 | Manter Veterinário | `paginas/veterinarios.html` (perfil Administrador) |
| 07 | Agendar Consulta | `paginas/agendar-consulta.html` (perfil Recepcionista) |
| 08 | Cancelar Consulta | botão "Cancelar" em `paginas/agenda.html` (perfil Recepcionista) |
| 09 | Consultar Agenda | `paginas/agenda.html` (dia, semana, profissional) |
| 10 | Registrar Atendimento | `paginas/atendimento.html` (perfil Veterinário), botão "Atender" na agenda |
| 11 | Manter Prontuário | aba "Histórico" de `paginas/atendimento.html` |
| 12 | Registrar Vacinação | `paginas/vacinacao.html` (perfil Veterinário) |
| 13 | Emitir Prescrição | `paginas/prescricao.html` (perfil Veterinário); a prescrição aparece no histórico do prontuário |
| 14 | Registrar Pagamento | `paginas/pagamentos.html` (perfil Recepcionista) |
| 15 | Dashboard Financeiro | `paginas/dashboard.html` (perfil Administrador); valores recebidos, atendimentos e ticket médio por período |


**14 de 17 requisitos (82,4%) estão implementados**, incluindo todos os de prioridade Alta. Faltam o 03 (Recuperar Senha), o 16 (Notificar Tutor) e o 17 (Relatórios): as telas deles mostram "prevista para uma próxima sprint".
As decisões que diferem da Etapa 1 estão em [`docs/ADRs-etapa-2.md`](docs/ADRs-etapa-2.md).

## Como rodar
Precisa só de um navegador e do Python (ou qualquer servidor de arquivos estáticos).

```bash
git clone https://github.com/ECBPedro/vetcareV2.git
cd vetcareV2
python3 -m http.server 8000
```
Abra http://localhost:8000 no navegador. (Não abra o `index.html` com duplo clique: os módulos JavaScript exigem um servidor.)

## Contas de teste
| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | carlos.silva@clinica.com | admin123 |
| Recepcionista | ana.souza@clinica.com | recep123 |
| Veterinário | paulo.reis@clinica.com | vet12345 |

Roteiro rápido: entre como **Recepcionista** → *Tutores e animais* (cadastre um tutor e um animal) → *Agendar consulta* (escolha animal, veterinário, data e horário) → *Agenda* (veja a consulta). Entre como **Veterinário** para ver só a própria agenda.
Para voltar aos dados iniciais, limpe o armazenamento do site no navegador (DevTools → Application → Local Storage → Clear).

## Testes automáticos
Precisa do Node.js 20 ou superior. Na pasta do projeto: `node --test`

## Estrutura (segue a arquitetura da Etapa 1)
```
js/
  app/                  telas: cada página tem seu arquivo (só chamam os controllers)
  api/controllers/      "porta de entrada": autoriza o perfil e chama o módulo
  api/seguranca/        token, perfis (RBAC) e permissões por ação
  modulos/<modulo>/     regras de negócio; index.js é a interface pública do módulo
  infraestrutura/       persistência (localStorage), cache em memória
  compartilhado/        datas e validações
```
Regra de dependência: tela → controller → módulo → repositório. Um módulo só importa o `index.js` de outro.

## Limitações conhecidas
Login e permissões são uma **simulação no navegador** (ADR-05 e ADR-07). Em um sistema real, isso é verificado no servidor.
