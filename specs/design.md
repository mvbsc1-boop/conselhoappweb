# Design — Conselho de Classe

## 1. API

A API será responsável por fornecer ao front-end os dados necessários para exibir as informações do Conselho de Classe.

O contrato de autenticação, rotas, permissões, modelos, validações, erros e fluxos está detalhado em [`docs/api.md`](../docs/api.md).

O front-end solicita as informações necessárias e a API retorna os dados organizados. Dessa forma, o front-end fica responsável pela apresentação das informações, enquanto a API fornece os dados que serão exibidos.

### 1.1 Dados do conselho

A API deve fornecer:

* Turma;
* Bimestre;
* Status do conselho;
* Quantidade de alunos;
* Quantidade de alunos avaliados;
* Quantidade de alunos pendentes;
* Quantidade de alunos em atenção;
* Média da turma por critério.

### 1.2 Dados dos alunos

Para cada aluno, a API deve fornecer:

* Nome;
* Média geral;
* Situação: avaliado, pendente ou em atenção;
* Encaminhamento, quando definido.

### 1.3 Dados da ficha do aluno

Ao abrir a ficha de um aluno, a API deve fornecer:

* Nome;
* Turma;
* Bimestre;
* Média geral;
* Média em cada um dos sete critérios;
* Observações dos professores;
* Encaminhamento definido pelo coordenador.

### 1.4 Dados da avaliação

A API deve fornecer e receber os dados da avaliação do professor:

* Aluno;
* Professor;
* Conselho;
* Nota de 0 a 5 para cada critério;
* Observação.

Os critérios são:

1. Frequência e pontualidade;
2. Participação nas aulas;
3. Entrega de atividades;
4. Organização e material;
5. Comportamento e respeito às normas;
6. Relacionamento com colegas;
7. Autonomia.

### 1.5 Dados do histórico

Para os conselhos fechados, a API deve fornecer:

* Turma;
* Bimestre;
* Status;
* Médias;
* Avaliações;
* Observações;
* Encaminhamentos.

---

# 2. API → Front-end

Os dados fornecidos pela API serão utilizados pelo front-end para preencher os elementos da interface.

### Exemplo

A API pode retornar:

```json
{
  "turma": "2º INFO A",
  "bimestre": "2º",
  "status": "aberto",
  "alunosAvaliados": 28,
  "alunosPendentes": 4,
  "alunosEmAtencao": 3
}
```

O front-end utiliza essas informações para apresentar:

* **Turma:** 2º INFO A
* **Bimestre:** 2º
* **Status:** Aberto
* **Avaliados:** 28
* **Pendentes:** 4
* **Em atenção:** 3

Da mesma forma, as médias e informações dos alunos recebidas pela API serão utilizadas para preencher as tabelas, cards e fichas do sistema.

---

# 3. Design do Conselho de Classe

## 3.1 Identidade visual

O sistema terá um visual simples, organizado e adequado ao ambiente escolar.

### Cores

* **Azul escuro (#1E3A5F):** cor principal da interface e da navegação.
* **Azul (#2563EB):** botões e ações principais.
* **Branco (#FFFFFF):** cards e áreas de conteúdo.
* **Cinza claro (#F5F7FA):** fundo das páginas.
* **Verde (#16A34A):** situações positivas e avaliações concluídas.
* **Amarelo (#F59E0B):** alertas e situações que precisam de atenção.
* **Vermelho (#DC2626):** situações críticas.
* **Cinza escuro (#1F2937):** textos principais.
* **Cinza (#6B7280):** textos secundários.

### Tipografia

Utilizar uma fonte simples e sem serifa, como **Inter**.

* Títulos: 24–28px;
* Subtítulos: 18–20px;
* Textos: 14–16px;
* Informações secundárias: 13–14px.

---

# 4. Painel do Conselho

O painel será a principal tela do coordenador durante o conselho.

Na parte superior serão mostrados:

* Nome da turma;
* Bimestre;
* Status do conselho.

Abaixo serão apresentados cards com:

* Média da turma;
* Alunos avaliados;
* Alunos pendentes;
* Alunos em atenção.

## Média por critério

As médias dos sete critérios serão apresentadas de forma visual, utilizando cards ou barras.

Os critérios serão:

1. Frequência e pontualidade;
2. Participação nas aulas;
3. Entrega de atividades;
4. Organização e material;
5. Comportamento e respeito às normas;
6. Relacionamento com colegas;
7. Autonomia.

## Lista de alunos

O painel terá uma tabela com:

| Aluno | Média geral | Situação | Encaminhamento | Ação |
| ----- | ----------: | -------- | -------------- | ---- |

A situação será identificada visualmente:

* **Avaliado:** verde;
* **Pendente:** amarelo;
* **Em atenção:** vermelho/amarelo.

A lista terá os filtros:

**Todos | Avaliados | Pendentes | Em atenção**

Também haverá uma busca pelo nome do aluno.

---

# 5. Ficha consolidada do aluno

Ao selecionar um aluno, será aberta sua ficha consolidada.

A ficha apresentará:

### Informações do aluno

* Nome;
* Turma;
* Bimestre;
* Média geral;
* Situação.

### Médias

Mostrar a média de cada um dos sete critérios.

Exemplo:

**Frequência e pontualidade — 4,2 / 5**

**Participação nas aulas — 3,8 / 5**

### Observações

As observações dos professores serão reunidas na ficha.

Cada observação deve indicar o professor que a registrou.

### Encaminhamento

O coordenador poderá selecionar uma única opção:

* Aprovado sem ressalvas;
* Acompanhamento pedagógico;
* Conversa com responsáveis;
* Reforço em disciplina específica.

---

# 6. Avaliação do professor

O professor terá acesso aos alunos das turmas em que leciona.

Para cada aluno, será apresentado um formulário com os sete critérios.

Cada critério terá uma escala:

**0 | 1 | 2 | 3 | 4 | 5**

Onde:

* **0 = crítico**
* **5 = excelente**

Também haverá um campo para observação.

O botão **"Salvar avaliação"** ficará destacado em azul.

Enquanto o conselho estiver aberto, o professor poderá editar sua avaliação.

---

# 7. Conselho fechado

Quando qualquer conta autenticada fechar o conselho, as avaliações passarão para o modo somente leitura.

A interface deverá:

* Desabilitar os campos de edição;
* Impedir alterações;
* Mostrar o status **"Fechado"**;
* Permitir a consulta das informações.

Deve aparecer uma mensagem informando:

**"Este conselho está fechado e suas informações são somente para consulta."**

---

# 8. Histórico

O histórico apresentará os conselhos já fechados.

Cada conselho será mostrado com:

* Turma;
* Bimestre;
* Status;
* Opção para visualizar.

Ao acessar um conselho anterior, suas informações serão exibidas somente para consulta.

---

# 9. Responsividade

O design deve funcionar em computadores, tablets e celulares.

Em telas menores:

* A navegação deve ser adaptada para um menu;
* Os cards devem se reorganizar;
* As tabelas devem permitir rolagem horizontal;
* Os campos e botões devem continuar fáceis de visualizar e utilizar.





Sim. Com base **exatamente no design que você mandou**, além da **Home/Painel do Conselho**, o aplicativo pode ser organizado nestas telas:

## 📱 Telas do Conselho de Classe

### 1. 🏠 Painel do Conselho — **Home**

É a tela principal do coordenador.

Contém:

* Turma e bimestre
* Status do conselho
* Média geral da turma
* Alunos avaliados
* Alunos pendentes
* Alunos em atenção
* Média dos 7 critérios
* Lista de alunos
* Filtros
* Busca
* Acesso à ficha de cada aluno

**Essa é a tela que você já pediu para fazer.**

---

### 2. 👨‍🎓 Lista de Alunos

Pode ser acessada pelo menu **“Alunos”**.

Mostra todos os alunos da turma de forma mais completa.

Deve ter:

* Nome
* Média geral
* Situação
* Encaminhamento
* Busca por nome
* Filtros:

  * Todos
  * Avaliados
  * Pendentes
  * Em atenção
* Botão para abrir a ficha do aluno

> Se o professor quiser, essa tela pode reutilizar a tabela da Home, mas em uma página própria.

---

### 3. 📄 Ficha Consolidada do Aluno

É aberta quando o coordenador seleciona um aluno.

Deve mostrar:

**Informações**

* Nome
* Turma
* Bimestre
* Média geral
* Situação

**Médias dos critérios**

1. Frequência e pontualidade
2. Participação nas aulas
3. Entrega de atividades
4. Organização e material
5. Comportamento e respeito às normas
6. Relacionamento com colegas
7. Autonomia

**Observações**

* Professor que escreveu
* Observação registrada

**Encaminhamento**

* Aprovado sem ressalvas
* Acompanhamento pedagógico
* Conversa com responsáveis
* Reforço em disciplina específica

---

### 4. ✏️ Avaliações — Professor

Tela acessada pelo professor através de **“Avaliações”**.

Deve mostrar:

* Turmas em que o professor leciona
* Lista de alunos
* Situação da avaliação
* Botão **“Avaliar”** ou **“Editar avaliação”**

---

### 5. 📝 Formulário de Avaliação do Aluno

É a tela que o professor utiliza para avaliar um aluno.

Deve conter:

**Informações**

* Nome do aluno
* Turma
* Bimestre
* Professor

**7 critérios**

Cada um com:

`0 | 1 | 2 | 3 | 4 | 5`

* Frequência e pontualidade
* Participação nas aulas
* Entrega de atividades
* Organização e material
* Comportamento e respeito às normas
* Relacionamento com colegas
* Autonomia

E também:

* Campo de observação
* Botão **“Salvar avaliação”**

Enquanto o conselho estiver aberto, o professor pode editar.

---

### 6. 👁️ Visualização da Avaliação

Quando uma avaliação já estiver preenchida, você pode ter uma tela de visualização.

Mostra:

* Professor
* Aluno
* Critérios
* Notas
* Observação
* Data da avaliação

Se o conselho estiver fechado, essa tela fica **somente para consulta**.

---

### 7. 📚 Histórico

Tela acessada pelo menu **“Histórico”**.

Mostra os conselhos que já foram encerrados.

Cada registro terá:

* Turma
* Bimestre
* Status
* Botão **“Visualizar”**

Exemplo:

| Turma     | Bimestre | Status  | Ação       |
| --------- | -------- | ------- | ---------- |
| 2º INFO A | 1º       | Fechado | Visualizar |
| 2º INFO A | 2º       | Fechado | Visualizar |
| 1º ADM B  | 2º       | Fechado | Visualizar |

---

### 8. 🔎 Visualização de Conselho Fechado

Ao clicar em **“Visualizar”** no histórico, abre o conselho antigo.

É praticamente o painel do conselho, porém:

🔒 **Tudo fica somente para leitura.**

Deve mostrar:

* Turma
* Bimestre
* Médias
* Alunos
* Avaliações
* Observações
* Encaminhamentos

E a mensagem:

> **“Este conselho está fechado e suas informações são somente para consulta.”**

Não deve existir botão para editar.

---

### 9. 📊 Relatórios

Como o menu do seu design possui **“Relatórios”**, essa tela também precisa ser criada.

Pode apresentar:

* Média geral da turma
* Média por critério
* Quantidade de alunos avaliados
* Quantidade de pendentes
* Quantidade em atenção
* Comparação entre critérios
* Informações gerais do conselho

Pode utilizar gráficos e indicadores.

---

### 10. ⚙️ Configurações

Tela acessada pelo menu **“Configurações”**.

Pode conter:

* Dados do usuário
* Preferências do sistema
* Configurações da conta
* Alterações de informações pessoais
* Preferências de interface

---

# 🧭 Então, a estrutura completa ficaria:

```text
CONSELHO DE CLASSE
│
├── 🏠 Painel do Conselho
│
├── 👨‍🎓 Alunos
│   └── 📄 Ficha do Aluno
│
├── 📝 Avaliações
│   ├── Lista de alunos
│   ├── Formulário de avaliação
│   └── Visualização da avaliação
│
├── 📚 Histórico
│   └── 🔒 Conselho fechado
│
├── 📊 Relatórios
│
└── ⚙️ Configurações
```

### ⭐ Para o seu projeto, eu consideraria **9 telas principais**:

| Nº | Tela                          | Usuário               |
| -- | ----------------------------- | --------------------- |
| 1  | **Painel do Conselho (Home)** | Coordenador           |
| 2  | **Alunos**                    | Coordenador           |
| 3  | **Ficha do Aluno**            | Coordenador           |
| 4  | **Avaliações**                | Professor             |
| 5  | **Formulário de Avaliação**   | Professor             |
| 6  | **Visualização da Avaliação** | Professor/Coordenador |
| 7  | **Histórico**                 | Coordenador           |
| 8  | **Conselho Fechado**          | Coordenador           |
| 9  | **Relatórios**                | Coordenador           |

**Configurações** seria uma 10ª tela, caso realmente faça parte do escopo do trabalho.

Uma observação importante: **“Conselho Fechado” não precisa necessariamente ser uma tela totalmente diferente**. Você pode reutilizar o **Painel do Conselho** e criar o estado **“Fechado / somente leitura”**. Da mesma forma, a “Visualização da Avaliação” pode ser um estado da própria tela de avaliação. Isso reduz bastante a quantidade de telas que você precisa desenvolver.
