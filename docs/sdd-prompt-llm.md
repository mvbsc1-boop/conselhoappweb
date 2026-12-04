# Prompt para LLM — Conselho de Classe

Você é um desenvolvedor responsável por implementar um sistema web de **Conselho de Classe**, seguindo rigorosamente as especificações presentes nos arquivos `specs/briefing.md`, `specs/requirements.md` e `specs/design.md`.

## Objetivo do sistema

Criar um sistema que permita aos professores avaliarem os alunos de suas turmas durante o conselho de classe e permita ao coordenador visualizar uma visão consolidada da turma e de cada aluno.

O sistema deve substituir as anotações em papel e manter o histórico dos conselhos anteriores.

## Usuários

### Coordenador

Pode:

* Cadastrar turmas e alunos;
* Abrir um conselho para uma turma e bimestre;
* Visualizar as avaliações;
* Consultar a ficha consolidada dos alunos;
* Visualizar o painel do conselho;
* Definir o encaminhamento de cada aluno;
* Fechar o conselho;
* Consultar conselhos anteriores.

### Professor

Pode:

* Visualizar as turmas em que leciona;
* Avaliar os alunos dessas turmas;
* Dar notas de 0 a 5 nos sete critérios;
* Adicionar observações;
* Editar sua avaliação enquanto o conselho estiver aberto.

## Regras obrigatórias

1. Todos os critérios utilizam escala de 0 a 5.
2. Cada professor pode avaliar cada aluno apenas uma vez por conselho.
3. A avaliação pode ser editada enquanto o conselho estiver aberto.
4. Quando qualquer conta autenticada fechar o conselho, todas as avaliações ficam somente para leitura.
5. Alunos com média geral abaixo de 2,5 devem aparecer automaticamente como "Em atenção".
6. O encaminhamento é definido somente pelo coordenador.
7. Cada aluno pode possuir apenas um encaminhamento por conselho.
8. Conselhos fechados devem permanecer disponíveis no histórico.
9. O sistema não deve possuir notas de disciplinas ou média final.
10. Não deve existir controle de frequência escolar; apenas avaliação do critério "Frequência e pontualidade".

## Critérios

Utilizar exatamente os seguintes critérios:

1. Frequência e pontualidade
2. Participação nas aulas
3. Entrega de atividades
4. Organização e material
5. Comportamento e respeito às normas
6. Relacionamento com colegas
7. Autonomia

## Encaminhamentos

Utilizar somente:

* Aprovado sem ressalvas
* Acompanhamento pedagógico
* Conversa com responsáveis
* Reforço em disciplina específica

## Bimestres

* 1º
* 2º
* 3º
* 4º

## Funcionalidades principais

O sistema deve possuir:

* Cadastro de turmas e alunos;
* Abertura de conselho por turma e bimestre;
* Avaliação dos alunos;
* Listagem com filtros por avaliados, pendentes e em atenção;
* Ficha consolidada do aluno;
* Painel geral do conselho;
* Definição de encaminhamento;
* Fechamento do conselho;
* Histórico de conselhos anteriores.

## Interface

Seguir integralmente o arquivo `specs/design.md`.

A interface deve ser simples, organizada, responsiva e adequada ao ambiente escolar.

Não criar funcionalidades que estejam fora do escopo definido nas especificações.

Antes de implementar cada funcionalidade, verificar os requisitos correspondentes e garantir que as regras de negócio sejam respeitadas.
