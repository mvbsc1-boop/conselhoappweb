# API — Conselho de Classe

API REST executável do Conselho de Classe. O servidor em `server.js` usa Sequelize para persistir turmas, usuários, alunos, conselhos, avaliações, encaminhamentos e vínculos no PostgreSQL.

## Banco de dados e execução

1. Instale as dependências:

```bash
npm install
```

2. Copie `.env.example` para `.env` e informe os dados do PostgreSQL em `DATABASE_URL` (ou `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` e `PGPASSWORD`).
3. Inicie a API:

```bash
npm start
```

Com `DB_AUTO_CREATE=true`, o servidor cria o banco `conselho_classe` se ainda não existir e o usuário tiver permissão `CREATEDB`; o Sequelize cria as tabelas e índices necessários. Para um banco já provisionado sem permissão de criação, use `DB_AUTO_CREATE=false`. A senha do PostgreSQL deve ficar somente no `.env`, que não é versionado.

O servidor fica disponível por padrão em `http://127.0.0.1:3000/api/v1`. A interface de login e cadastro fica em `http://127.0.0.1:3000/`.

O Live Server serve apenas os arquivos do front-end; ele não inicia a API nem o PostgreSQL. Para usá-lo, mantenha o PostgreSQL configurado e ativo, inicie a API em um terminal com `npm start` e abra a página pelo Live Server. O front-end local encaminha as chamadas diretamente para `http://127.0.0.1:3000/api/v1`. Alternativamente, abra `http://127.0.0.1:3000/` para servir o front-end e a API pelo mesmo processo.

No VS Code, a tarefa `Iniciar API Conselho de Classe` pode executar `npm start` ao abrir a pasta. Se a conexão falhar, confira o terminal da tarefa e acesse `http://127.0.0.1:3000/health`; a resposta deve indicar `{"status":"ok","database":"connected"}`.

## Deploy no Render pelo Git

O arquivo `render.yaml` configura um Blueprint com a aplicação Node.js e um PostgreSQL persistente. Para publicar:

1. Envie o repositório para o GitHub e, no Render, crie um **Blueprint** conectado a esse repositório.
2. Revise os recursos definidos por `render.yaml` e confirme a criação. A configuração usa um serviço web gratuito (que pode entrar em suspensão após inatividade) e um plano PostgreSQL pago para evitar a expiração do banco gratuito. Verifique os preços atuais antes de confirmar.
3. Quando solicitado, informe `ADMIN_EMAIL` e uma senha forte para `ADMIN_PASSWORD`. Essas variáveis criam a conta inicial de coordenação; não use a senha de demonstração em produção.
4. Após o deploy, abra a URL do serviço Render. A interface e a API usam o mesmo domínio; `/health` verifica a conexão com o banco.

O deploy cria um banco novo e não copia os dados locais. O banco PostgreSQL gratuito do Render expira após 30 dias; não o use para dados que precisam ser mantidos.

Na primeira inicialização sem usuário existente, cria um coordenador:

- E-mail: `coordenador@conselho.local`
- Senha local de demonstração: `Conselho123!`

Configure `ADMIN_EMAIL` e `ADMIN_PASSWORD` antes da primeira inicialização para substituir essa conta. O servidor usa `HOST=127.0.0.1` por padrão; altere a senha de demonstração antes de expor o serviço.

O servidor importa automaticamente os dados de `data/database.json`, caso esse arquivo da versão anterior exista e as tabelas ainda não contenham usuários. O arquivo legado é preservado.
Se a turma `3º Ano` ainda não existir, a inicialização a cria com 32 nomes fictícios de exemplo em ordem alfabética. A lista só é inserida se a turma ainda não tiver alunos; os antigos registros `Estudante Exemplo` são atualizados para esses nomes.

Para executar os testes automatizados:

```bash
npm test
```

Os testes usam SQLite isolado; a configuração normal da aplicação usa PostgreSQL.

## 1. Convenções

- Base URL: `/api/v1`
- Transporte: HTTPS em produção.
- Corpo e respostas: JSON em UTF-8.
- Datas e horários: ISO 8601 em UTC; datas sem horário no formato `YYYY-MM-DD`.
- Identificadores: UUID.
- Autenticação: `Authorization: Bearer <token>`.
- Nomes de propriedades em `camelCase`; enums em minúsculas e com `_`.
- Listagens paginadas usam `page` (padrão `1`) e `pageSize` (padrão `20`, máximo `100`).
- Médias são números decimais arredondados para uma casa decimal na resposta; os cálculos usam a precisão completa antes do arredondamento.
- A API valida autorização e regras de negócio em toda requisição. Ocultar controles na interface não substitui essas verificações.

### Cabeçalhos

```http
Content-Type: application/json
Authorization: Bearer <token>
```

Respostas que alteram recursos devem enviar `Cache-Control: no-store`. Respostas de erro usam o formato definido na seção 8.

## 2. Perfis e permissões

| Ação | Coordenador (`coordinator`) | Professor (`teacher`) |
| --- | --- | --- |
| Consultar turmas | Todas as turmas | Todas as turmas |
| Criar/editar turma e aluno | Sim | Não |
| Abrir conselho | Sim | Sim |
| Fechar conselho | Sim | Sim |
| Consultar painel | Sim | Sim |
| Consultar ficha e avaliações consolidadas | Sim | Sim |
| Criar/editar avaliação | Sim, para conselho aberto | Sim, para conselho aberto |
| Definir encaminhamento | Sim, para conselho aberto | Sim, para conselho aberto |
| Consultar histórico | Sim | Sim |

O perfil e o usuário são obtidos do token, nunca aceitos como autoridade a partir do corpo da requisição. IDs de recursos são sempre verificados contra as turmas que o usuário pode acessar.

## 3. Rotas

Todas as rotas abaixo são relativas a `/api/v1`, exceto `GET /health`, que fica na raiz. Salvo indicação contrária, exigem autenticação.

### Autenticação

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `POST /auth/login` | Público | Autenticar e obter token |
| `POST /auth/register` | Público | Cadastrar conta de professor |
| `POST /auth/logout` | Autenticado | Invalidar a sessão/token |
| `GET /auth/me` | Autenticado | Obter usuário e perfil atuais |
| `GET /health` | Público | Verificar disponibilidade do servidor |

### Critérios fixos

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `GET /criteria` | Autenticado | Consultar os sete critérios fixos, na ordem oficial |

### Turmas e alunos

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `GET /classes` | Autenticado | Listar todas as turmas |
| `POST /classes` | Coordenador | Cadastrar turma |
| `GET /classes/{classId}` | Autenticado | Consultar turma |
| `PATCH /classes/{classId}` | Coordenador | Atualizar turma |
| `GET /classes/{classId}/students` | Autenticado | Listar alunos; filtros `search`, `page`, `pageSize` |
| `POST /classes/{classId}/students` | Coordenador | Cadastrar aluno na turma |
| `GET /classes/{classId}/teachers` | Coordenador | Listar professores associados à turma |
| `PUT /classes/{classId}/teachers/{teacherId}` | Coordenador | Associar professor à turma |
| `DELETE /classes/{classId}/teachers/{teacherId}` | Coordenador | Remover professor da turma |
| `GET /students/{studentId}` | Autenticado | Consultar aluno |
| `PATCH /students/{studentId}` | Coordenador | Atualizar dados ou turma do aluno |

Na rota de alunos do conselho, `status` aceita `evaluated`, `pending` ou `attention`. `attention` é calculado pela média e não pode ser definido manualmente. Alunos com média exatamente `2.5` não estão em atenção.

### Usuários

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `GET /users` | Coordenador | Listar contas; filtro `role`, com paginação |
| `GET /users/{userId}` | Coordenador | Consultar conta |
| `POST /users` | Coordenador | Cadastrar professor |

`POST /auth/register` recebe `name`, `email`, `password` e `passwordConfirmation`. Ele cria sempre um usuário `teacher`, exige senha de pelo menos 10 caracteres e não permite escolher perfil no corpo. `POST /users` continua restrito à coordenação para cadastrar professores. Contas `coordinator` só são criadas pela configuração inicial; não há cadastro público de administradores.

### Conselhos

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `GET /councils` | Autenticado | Listar todos os conselhos; filtros `classId`, `schoolYear`, `term`, `status`, `page`, `pageSize` |
| `POST /councils` | Autenticado | Abrir conselho ou retornar o existente para turma, ano letivo e bimestre |
| `GET /councils/{councilId}` | Autenticado | Consultar metadados/status do conselho |
| `GET /councils/{councilId}/dashboard` | Autenticado | Obter resumo, médias e contagens do painel |
| `GET /councils/{councilId}/students` | Autenticado | Listar alunos com médias, situação e encaminhamento; mesmos filtros de busca e paginação |
| `GET /councils/{councilId}/students/{studentId}` | Autenticado | Obter ficha consolidada com avaliações e observações de todos os professores |
| `POST /councils/{councilId}/close` | Autenticado | Fechar conselho e tornar seus dados imutáveis |

`term` aceita `1`, `2`, `3` ou `4`; `status` aceita `open` ou `closed`. O ano letivo faz parte da identidade do conselho para permitir histórico de anos diferentes.

### Avaliações

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `GET /councils/{councilId}/students/{studentId}/evaluations` | Autenticado | Listar avaliações do aluno no conselho |
| `GET /councils/{councilId}/students/{studentId}/my-evaluation` | Autenticado | Consultar sua avaliação; `404` se ainda não existir |
| `PUT /councils/{councilId}/students/{studentId}/my-evaluation` | Autenticado | Criar ou substituir a própria avaliação enquanto aberto |

O `PUT` usa o usuário autenticado como autor e funciona como upsert de um único recurso por usuário/aluno/conselho. O cliente não informa `teacherId` nem os IDs dos critérios. Qualquer usuário autenticado pode avaliar alunos enquanto o conselho estiver aberto.

Como o cadastro é público, qualquer conta autenticada pode consultar todas as turmas, alunos, conselhos, avaliações e observações. Isso pode expor dados pessoais de estudantes; mantenha o servidor restrito ao público autorizado e não o exponha à internet sem implementar controles de acesso apropriados.

### Encaminhamentos e relatórios

| Método e rota | Acesso | Finalidade |
| --- | --- | --- |
| `PUT /councils/{councilId}/students/{studentId}/referral` | Autenticado | Criar ou substituir o encaminhamento único enquanto aberto |
| `GET /councils/{councilId}/reports` | Autenticado | Consultar agregados do conselho |

`GET /reports` não é necessário para obter os indicadores do conselho atual; use `/dashboard`. A rota de relatórios fornece os mesmos agregados para relatórios e exportação futura no próprio front-end, sem gerar documentos.

## 4. Modelos e valores

### Usuário

```json
{
  "id": "8b0e8ac8-3619-4cee-bc09-b73c10ee08db",
  "name": "Ana Luiza",
  "email": "ana@escola.edu.br",
  "role": "coordinator"
}
```

`role`: `coordinator` ou `teacher`.

### Turma e aluno

```json
{
  "id": "8d6a0492-4c84-47e1-a536-0e4508fc961b",
  "name": "2º INFO A",
  "active": true
}
```

```json
{
  "id": "d4ae8c1f-771c-4c04-9825-435fc72c5f96",
  "name": "Ana Beatriz Costa",
  "classId": "8d6a0492-4c84-47e1-a536-0e4508fc961b",
  "active": true
}
```

### Conselho

```json
{
  "id": "c1ac170c-b7c1-4412-8a64-3ea7e2bb8a4c",
  "class": { "id": "8d6a0492-4c84-47e1-a536-0e4508fc961b", "name": "2º INFO A" },
  "schoolYear": 2026,
  "term": 2,
  "status": "open",
  "openedAt": "2026-06-01T12:00:00Z",
  "closedAt": null
}
```

### Critérios

`GET /criteria` retorna uma lista ordenada com `id`, `key`, `name` e `description`. As chaves imutáveis são `attendance`, `participation`, `assignments`, `organization`, `conduct`, `relationships` e `autonomy`, na ordem definida em `specs/briefing.md`.

### Avaliação

O corpo de `PUT .../my-evaluation`:

```json
{
  "scores": {
    "attendance": 4,
    "participation": 3,
    "assignments": 5,
    "organization": 4,
    "conduct": 4,
    "relationships": 5,
    "autonomy": 3
  },
  "observation": "Participa bem das atividades em grupo."
}
```

Todos os sete critérios são obrigatórios; cada nota é um número inteiro de `0` a `5`. `observation` é opcional, aceita `null` ou texto de até 2.000 caracteres.

Resposta:

```json
{
  "id": "b7da63d8-fd69-47d8-9e45-cf90775c1f7e",
  "councilId": "c1ac170c-b7c1-4412-8a64-3ea7e2bb8a4c",
  "studentId": "d4ae8c1f-771c-4c04-9825-435fc72c5f96",
  "teacher": { "id": "8b0e8ac8-3619-4cee-bc09-b73c10ee08db", "name": "Ana Luiza" },
  "scores": {
    "attendance": 4,
    "participation": 3,
    "assignments": 5,
    "organization": 4,
    "conduct": 4,
    "relationships": 5,
    "autonomy": 3
  },
  "observation": "Participa bem das atividades em grupo.",
  "updatedAt": "2026-06-01T12:30:00Z"
}
```

### Ficha consolidada

`GET /councils/{councilId}/students/{studentId}` retorna aluno, turma, bimestre, médias, situação, observações com autoria e encaminhamento:

```json
{
  "student": { "id": "d4ae8c1f-771c-4c04-9825-435fc72c5f96", "name": "Ana Beatriz Costa" },
  "class": { "id": "8d6a0492-4c84-47e1-a536-0e4508fc961b", "name": "2º INFO A" },
  "council": { "id": "c1ac170c-b7c1-4412-8a64-3ea7e2bb8a4c", "schoolYear": 2026, "term": 2, "status": "open" },
  "average": 4.1,
  "status": "evaluated",
  "criteriaAverages": {
    "attendance": 4.2,
    "participation": 4,
    "assignments": 4.3,
    "organization": 4.1,
    "conduct": 4.2,
    "relationships": 4,
    "autonomy": 4.3
  },
  "observations": [
    { "teacherId": "8b0e8ac8-3619-4cee-bc09-b73c10ee08db", "teacherName": "Ana Luiza", "text": "Participa bem das atividades em grupo.", "updatedAt": "2026-06-01T12:30:00Z" }
  ],
  "referral": { "type": "pedagogical_follow_up", "updatedAt": "2026-06-02T10:00:00Z" }
}
```

`status`: `pending` se não houver avaliações; `attention` se a média geral for menor que `2.5`; caso contrário, `evaluated`. Aluno pendente não tem média nem situação de atenção até existir avaliação. As médias por critério são calculadas primeiro pela média das notas daquele critério entre as avaliações existentes; a média geral é a média das sete médias por critério. A média da turma usa a média dos alunos avaliados.

### Encaminhamento

O corpo de `PUT .../referral`:

```json
{ "type": "pedagogical_follow_up" }
```

Valores permitidos: `no_concerns` (Aprovado sem ressalvas), `pedagogical_follow_up` (Acompanhamento pedagógico), `contact_guardians` (Conversa com responsáveis), `subject_remediation` (Reforço em disciplina específica). Se nenhum encaminhamento foi definido, `referral` é `null`.

### Painel e paginação

`GET /councils/{councilId}/dashboard` retorna `council`, `classAverage`, `studentCounts` (`total`, `evaluated`, `pending`, `attention`) e `criteriaAverages` por chave fixa. Cada item de `/councils/{councilId}/students` contém `student`, `average`, `status` e `referral`.

Listagens paginadas usam:

```json
{
  "data": [],
  "pagination": { "page": 1, "pageSize": 20, "totalItems": 32, "totalPages": 2 }
}
```

## 5. Fluxos principais

### A. Login e carregamento inicial

1. Um professor sem conta envia `POST /auth/register` com nome, e-mail, senha e confirmação; a API cria uma conta `teacher`.
2. O front-end envia `POST /auth/login` com `email` e `password`.
3. A API valida as credenciais e retorna `accessToken`, `tokenType` (`Bearer`), `expiresIn` e `user`.
4. O front-end envia o token em `GET /auth/me` e `GET /classes`.
5. Qualquer usuário autenticado pode abrir um conselho ou consultar `GET /councils?status=open`.
6. O front-end carrega painel e lista de alunos com as rotas correspondentes.

Exemplo de cadastro público:

```json
{
  "name": "Joana Professora",
  "email": "joana@escola.edu.br",
  "password": "SenhaSegura123!",
  "passwordConfirmation": "SenhaSegura123!"
}
```

Resposta `201 Created`:

```json
{
  "message": "Cadastro concluído. Entre com sua conta de professor.",
  "user": {
    "id": "8b0e8ac8-3619-4cee-bc09-b73c10ee08db",
    "name": "Joana Professora",
    "email": "joana@escola.edu.br",
    "role": "teacher",
    "active": true
  }
}
```

Exemplo de login:

```json
{ "email": "ana@escola.edu.br", "password": "senha" }
```

Resposta:

```json
{
  "accessToken": "<token>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": { "id": "8b0e8ac8-3619-4cee-bc09-b73c10ee08db", "name": "Ana Luiza", "role": "coordinator" }
}
```

### B. Cadastro e abertura do conselho (coordenador)

1. Consultar turmas: `GET /classes`.
2. Se necessário, criar turma com `POST /classes` e alunos com `POST /classes/{classId}/students`.
3. Abrir conselho com `POST /councils`, enviando `classId`, `schoolYear` e `term`.
4. A API valida o perfil, a turma, o bimestre e a unicidade da combinação turma/ano/bimestre.
5. Em caso de sucesso, retorna `201 Created` com o conselho em status `open`.
6. Carregar painel: `GET /councils/{councilId}/dashboard`; carregar tabela: `GET /councils/{councilId}/students`.

Corpo:

```json
{
  "classId": "8d6a0492-4c84-47e1-a536-0e4508fc961b",
  "schoolYear": 2026,
  "term": 2
}
```

### C. Avaliação do aluno (usuário autenticado)

1. Abrir um conselho com status `open`.
2. Consultar os alunos com `GET /councils/{councilId}/students`.
3. Consultar avaliação própria com `GET .../my-evaluation`; `404` significa que ainda não foi criada.
4. Enviar os sete valores e observação com `PUT .../my-evaluation`.
5. A API verifica autenticação, status do conselho e valores obrigatórios.
6. A API cria ou atualiza somente a avaliação daquele usuário/aluno/conselho e retorna `200 OK`.
7. Médias, status e painel são recalculados a partir das avaliações salvas.

### D. Ficha e encaminhamento (usuário autenticado)

1. Abrir `GET /councils/{councilId}/students/{studentId}` para consultar médias e observações.
2. Enviar `PUT /councils/{councilId}/students/{studentId}/referral` com uma opção permitida.
3. A API cria ou substitui o único encaminhamento daquele aluno naquele conselho e retorna o valor atualizado.
4. Recarregar a ficha ou atualizar o encaminhamento localmente a partir da resposta.

### E. Fechamento e histórico (usuário autenticado)

1. Solicitar confirmação no front-end antes de enviar `POST /councils/{councilId}/close`.
2. A API exige autenticação e faz a transição atômica de `open` para `closed`, registrando `closedAt`.
3. Após fechar, qualquer tentativa de alterar avaliação ou encaminhamento retorna `409 COUNCIL_CLOSED`.
4. Listar conselhos fechados com `GET /councils?status=closed&schoolYear=2026`.
5. Abrir o conselho pelo ID e consultar painel, ficha e avaliações sem permitir alterações.

A lista de alunos do conselho é registrada como uma fotografia no momento de sua abertura. Alunos cadastrados depois não entram nesse conselho; renomear ou transferir um aluno não altera o conteúdo dos conselhos já abertos ou fechados.

### F. Cadastro de professor e associação à turma

1. Criar uma conta de professor com `POST /users`.
2. Criar ou consultar a turma desejada.
3. Associar o professor com `PUT /classes/{classId}/teachers/{teacherId}`.
4. O professor autentica com `POST /auth/login`; `GET /classes` retorna apenas as turmas às quais ele foi associado.
5. Para remover o acesso, a coordenação usa `DELETE /classes/{classId}/teachers/{teacherId}`.

## 6. Exemplos de operações

### Criar turma

`POST /api/v1/classes`

```json
{ "name": "2º INFO A" }
```

Sucesso: `201 Created`, corpo da turma criada.

### Cadastrar aluno

`POST /api/v1/classes/{classId}/students`

```json
{ "name": "Ana Beatriz Costa" }
```

Sucesso: `201 Created`, corpo do aluno criado.

### Fechar conselho

`POST /api/v1/councils/{councilId}/close`

Sem corpo. Sucesso: `200 OK`, corpo com o conselho atualizado (`status: "closed"` e `closedAt` preenchido). Repetir a chamada para conselho já fechado retorna `409 COUNCIL_ALREADY_CLOSED`.

## 7. Códigos HTTP

| Código | Quando usar |
| --- | --- |
| `200 OK` | Consulta, atualização ou ação concluída |
| `201 Created` | Recurso criado |
| `204 No Content` | Logout concluído sem corpo |
| `400 Bad Request` | JSON inválido ou parâmetros malformados |
| `401 Unauthorized` | Token ausente, inválido ou expirado |
| `403 Forbidden` | Perfil sem permissão ou usuário sem vínculo com a turma |
| `404 Not Found` | Recurso inexistente ou fora do escopo de acesso |
| `409 Conflict` | Duplicidade, transição inválida ou conselho fechado |
| `422 Unprocessable Entity` | Campos inválidos ou regra de validação não atendida |
| `500 Internal Server Error` | Falha inesperada; não expor detalhes internos |

## 8. Formato de erro

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Verifique os dados enviados.",
    "details": [
      { "field": "scores.attendance", "reason": "Deve ser um número entre 0 e 5." }
    ],
    "requestId": "c6897c92-6f72-4d47-b7fa-873b40467c7d"
  }
}
```

Códigos de domínio previstos:

| Código | HTTP | Significado |
| --- | --- | --- |
| `INVALID_CREDENTIALS` | `401` | E-mail ou senha inválidos |
| `FORBIDDEN` | `403` | Ação não permitida para o perfil |
| `VALIDATION_ERROR` | `422` | Campo obrigatório, enum ou nota inválida |
| `COUNCIL_CLOSED` | `409` | Recurso não pode ser alterado após fechamento |
| `COUNCIL_ALREADY_CLOSED` | `409` | Conselho já foi fechado |
| `CLASS_ASSIGNMENT_REQUIRED` | `403` | Professor não está atribuído à turma |

Não retornar mensagens de sucesso quando uma ação falhar. O front-end deve apresentar `message` ao usuário e usar `details` para indicar campos com erro.

## 9. Regras de integridade para implementação

- Impor unicidade de conselho por `classId + schoolYear + term`.
- Impor unicidade de avaliação por `councilId + studentId + teacherId`.
- Impor unicidade de encaminhamento por `councilId + studentId`.
- Registrar no conselho uma fotografia da lista e dos nomes dos alunos ativos no momento da abertura; alterações posteriores no cadastro não devem reescrever o histórico.
- Verificar os sete critérios no servidor; ignorar/rejeitar chaves desconhecidas.
- Executar validação do status e escrita no mesmo contexto transacional para impedir alteração concorrente durante o fechamento.
- Fechamento é uma transição irreversível `open → closed`; não há rota para reabrir no escopo atual.
- Em conselho fechado, consultas seguem disponíveis e operações de escrita são recusadas.
- Manter identificadores de professor e datas gerados pelo servidor.
- Não incluir alunos inativos em avaliações novas; preservar suas informações em conselhos anteriores.
- Não incluir notas de disciplinas, frequência escolar, aprovação/reprovação anual, atas, assinaturas ou geração de documentos.

## 10. Operação e produção

O PostgreSQL é a fonte de dados da API. O Sequelize aplica as restrições de unicidade para conselho, avaliação e encaminhamento. As sessões de autenticação ainda são mantidas em memória e expiram após uma hora; reiniciar o servidor invalida tokens ativos. Para produção, configure TLS, backups e uma estratégia versionada de migrations antes de evoluir o esquema.
