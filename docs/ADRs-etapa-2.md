# ADRs da Etapa 2 – desvios em relação à arquitetura da Etapa 1

Numeração continua a da Etapa 1 (ADR 01 a 04). Todas com status **Aceito**.

## ADR 05 – Execução totalmente no navegador (sem servidor)
- **O que mudou:** a Etapa 1 previa API REST com autorização no servidor (ADR 02) e dois servidores de aplicação (ADR 03). Nesta sprint a aplicação roda inteira no navegador; os *controllers* são funções JavaScript.
- **Justificativa:** o trabalho avalia a arquitetura e as regras de negócio; um servidor exigiria mais infraestrutura e tempo do que a Sprint comporta. Manter as camadas (tela → controller → módulo → repositório) preserva o desenho.
- **Consequências:** (+) simples de rodar e de demonstrar. (−) a segurança é só simulada (ver ADR 07); sem servidor não há redundância (ADR 03 não se aplica). **Migração:** trocar a chamada direta aos controllers por `fetch` para uma API, sem mudar módulos.

## ADR 06 – Persistência em localStorage atrás de repositórios
- **O que mudou:** em vez de banco relacional (PostgreSQL) com índices e paginação, os dados ficam no `localStorage`.
- **Justificativa:** sem servidor não há banco; escondemos o armazenamento atrás de `colecao.js` e dos repositórios, então trocar por um banco real altera só a pasta `infraestrutura/persistencia`.
- **Consequências:** (+) sem instalação. (−) dados presos ao navegador; sem transações nem integridade referencial (as regras ficam no código); sem índices (volume pequeno).

## ADR 07 – Autenticação simulada
- **O que mudou:** a ADR 03 pedia hash de senha (Argon2id), JWT assinado, bloqueio após 5 falhas e recuperação por token. Aqui o token é apenas codificado em base64 (qualquer um poderia forjá-lo) e as senhas de teste ficam em texto; REQ 03 não foi implementado.
- **Justificativa:** sem servidor não existe segredo para assinar tokens. Mantivemos o fluxo (login → token com validade de 30 min → permissão por perfil verificada a cada ação no controller) e a mensagem genérica de erro.
- **Atualização (REQ 01):** as senhas cadastradas pela tela de usuários também ficam em texto no armazenamento do navegador, e a tela nunca as exibe. A porta de entrada passou a conferir o usuário no cadastro a cada ação: quem é inativado perde o acesso na hora e o perfil vale o que está cadastrado, não o gravado no token.
- **Consequências:** (+) o RBAC aparece funcionando e testado. (−) **não é seguro para produção**; documentado no README.

## ADR 08 – Interface em páginas HTML separadas, sem framework (não é SPA)
- **O que mudou:** a Etapa 1 descrevia uma SPA; aqui cada tela é uma página HTML com um módulo JavaScript.
- **Justificativa:** menor curva de aprendizado e nenhuma dependência para instalar; o visual segue exatamente os protótipos do Figma.
- **Consequências:** (+) simples. (−) o **cache da agenda** (ADR 04) vive em memória e é recriado a cada página aberta; navegação recarrega a página.

## ADR 09 – Agendamento duplo evitado só por validação no código
- **O que mudou:** a decisão da Etapa 1 previa também uma restrição de intervalo no banco.
- **Justificativa:** `localStorage` não tem restrições. A regra (`ConflictValidator`, função `agendar`) consulta o **repositório**, nunca o cache, antes de gravar.
- **Consequências:** (+) regra testada (`tests/regras.test.mjs`). (−) duas abas abertas ao mesmo tempo poderiam, em teoria, agendar o mesmo horário; um banco real resolveria com a restrição.

## ADR 10 – Eventos de domínio e Auditoria em versão mínima; Notificações adiadas
- **O que mudou:** a Etapa 1 previa um barramento de eventos consumido por Notificações e Auditoria. Foi implementado um barramento **em memória** (`compartilhado/eventos.js`) e a Auditoria registra apenas dois eventos, `AtendimentoRegistrado` e `ProntuarioAcessado`. **Notificações (REQ 16) continuam adiadas.**
- **Justificativa:** o protótipo promete "este acesso será registrado na trilha de auditoria" e dados clínicos exigem rastreabilidade (Segurança e LGPD). O Prontuário só publica o evento; a Auditoria assina, sem um módulo conhecer o outro, como na Etapa 1.
- **Consequências:** (+) trilha com quem, o quê e quando, sem conteúdo clínico, consultável pelo Administrador (`auditoria.controller.js`). (−) o barramento vive só na página aberta (não há *outbox* nem entrega garantida); a trilha fica no `localStorage` e não há tela para consultá-la; sem Notificações nenhum e-mail é enviado.

## ADR 11 – "Enviar ao tutor" e lembrete de vacina sem o módulo Notificações
- **O que mudou:** o protótipo prevê o botão "Enviar ao tutor" na prescrição e um lembrete ao tutor após registrar a vacina. Sem o módulo Notificações (REQ 16), **nada é enviado**: "Enviar ao tutor" apenas marca a prescrição como *disponibilizada* e a folha pode ser **impressa**; a tela de vacinação deixa claro que o lembrete depende do REQ 16.
- **Justificativa:** o envio de e-mail pertence ao módulo Notificações, adiado na ADR 10. Os eventos `VacinaRegistrada` e `PrescricaoDisponibilizada` já são publicados, então o módulo pode ser ligado depois sem alterar Vacinação nem Prescrição.
- **Consequências:** (+) a prescrição já pode ser entregue em papel. (−) o tutor não recebe nada automaticamente.

## ADR 12 – Preço único da consulta no Financeiro
- **O que mudou:** a Etapa 1 só dizia que o sistema registra pagamentos de consultas e procedimentos. Foi adotado um **valor único de R$ 180,00 por consulta realizada** (`VALOR_DA_CONSULTA`), sem catálogo de procedimentos. O pagamento pode ser parcial (vários pagamentos até quitar) e os valores ficam em centavos.
- **Justificativa:** o documento de requisitos não define tabela de preços; um valor fixo permite calcular o "total a receber" e validar o saldo sem criar um cadastro novo.
- **Consequências:** (+) regra simples e testada (excesso de valor, parcelamento só no crédito, datas). (−) procedimentos com preços diferentes exigiriam um cadastro de serviços (trabalho futuro).
