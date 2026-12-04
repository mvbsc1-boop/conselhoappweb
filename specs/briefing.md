# Briefing — Conselho de Classe

**Equipe:** 3 — Ana Luisa e Milena

## 1. Contexto

Ao final de cada bimestre, a escola realiza o conselho de classe para discutir o desempenho dos alunos.

Atualmente, cada professor leva suas próprias anotações em papel. Isso torna a reunião mais demorada, dificulta a comparação das informações e faz com que os registros não sejam facilmente aproveitados no conselho seguinte.

## 2. Problema

Não existe uma visão consolidada do aluno com as avaliações dos diferentes professores.

Além disso, as informações discutidas no conselho não ficam organizadas para consultas futuras.

## 3. Objetivo

Criar um sistema que centralize as avaliações comportamentais dos alunos, facilite a consulta durante o conselho e mantenha um histórico dos conselhos anteriores.

## 4. Atores

### Coordenador — admin

Responsável por:

* Abrir e fechar o conselho;
* Visualizar as avaliações;
* Consultar os alunos;
* Definir o encaminhamento;
* Consultar o histórico.

### Professor

Responsável por avaliar os alunos das turmas em que leciona.

## 5. Entidades principais

* **Conselho:** turma + bimestre + situação do conselho.
* **Aluno:** estudante pertencente a uma turma.
* **Avaliação:** notas dadas por um professor aos critérios e observação.
* **Professor:** responsável pelas avaliações.
* **Encaminhamento:** decisão definida pelo coordenador para cada aluno.

## 6. Funcionalidades

### Cadastro

* Cadastrar turmas;
* Cadastrar alunos;
* Associar alunos às turmas.

### Conselho

* Abrir conselho para uma turma e bimestre;
* Visualizar o conselho atual;
* Fechar o conselho;
* Consultar conselhos anteriores.

### Avaliação

O professor avalia cada aluno de 0 a 5 nos sete critérios fixos e pode adicionar uma observação.

### Listagem

Mostrar todos os alunos da turma e permitir filtrar por:

* Avaliados;
* Pendentes;
* Em atenção.

### Ficha consolidada

Exibir:

* Média de cada critério entre os professores;
* Média geral;
* Observações dos professores;
* Encaminhamento definido pelo coordenador.

### Painel do conselho

Exibir:

* Média da turma em cada critério;
* Alunos abaixo do ponto de corte;
* Lista de alunos em atenção.

## 7. Regras de negócio

1. A escala de avaliação é de 0 a 5.
2. 0 representa uma situação crítica e 5 representa uma situação excelente.
3. Cada professor pode avaliar cada aluno uma única vez em cada conselho.
4. O professor pode editar sua avaliação enquanto o conselho estiver aberto.
5. Depois do fechamento, as avaliações ficam somente para leitura.
6. O aluno com média geral menor que 2,5 entra automaticamente na lista "Em atenção".
7. O encaminhamento é escolhido pelo coordenador.
8. Cada aluno possui apenas um encaminhamento por conselho.
9. Conselhos fechados permanecem no histórico.
10. Os critérios são fixos e não podem ser cadastrados ou alterados.

## 8. Critérios de avaliação

| Critério                           | O que observar                            |
| ---------------------------------- | ----------------------------------------- |
| Frequência e pontualidade          | Comparece e chega no horário              |
| Participação nas aulas             | Pergunta, responde e se envolve           |
| Entrega de atividades              | Faz e entrega no prazo                    |
| Organização e material             | Traz o material e mantém o caderno em dia |
| Comportamento e respeito às normas | Postura em sala e cumprimento das regras  |
| Relacionamento com colegas         | Convivência e trabalho em grupo           |
| Autonomia                          | Busca resolver antes de pedir ajuda       |

## 9. Encaminhamentos

O coordenador deve escolher apenas uma opção:

* Aprovado sem ressalvas;
* Acompanhamento pedagógico;
* Conversa com responsáveis;
* Reforço em disciplina específica.

## 10. Bimestres

* 1º bimestre;
* 2º bimestre;
* 3º bimestre;
* 4º bimestre.

## 11. Fora do escopo

O sistema não terá:

* Notas das disciplinas;
* Boletim;
* Média final;
* Decisão de aprovação ou reprovação anual;
* Controle de frequência;
* Ata da reunião;
* Assinatura dos participantes;
* Geração de documentos.
