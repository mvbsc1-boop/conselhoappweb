# Requirements — Conselho de Classe

## 1. Requisitos Funcionais

### RF01 — Cadastro de turmas

O sistema deve permitir que o coordenador cadastre, visualize e edite turmas.

### RF02 — Cadastro de alunos

O sistema deve permitir que o coordenador cadastre alunos e os associe a uma turma.

### RF03 — Visualização das turmas

O sistema deve permitir que o usuário visualize as turmas disponíveis de acordo com seu perfil.

### RF04 — Abertura do conselho

O sistema deve permitir que qualquer usuário autenticado abra um conselho selecionando uma turma e um bimestre.

Os bimestres disponíveis são:

* 1º;
* 2º;
* 3º;
* 4º.

### RF05 — Status do conselho

O sistema deve apresentar o status do conselho, que poderá ser:

* Aberto;
* Fechado.

### RF06 — Avaliação dos alunos

O sistema deve permitir que qualquer usuário autenticado avalie os alunos da turma selecionada em um conselho aberto.

Cada avaliação deve conter uma nota de 0 a 5 para cada um dos sete critérios e uma observação opcional.

### RF07 — Critérios de avaliação

O sistema deve utilizar os seguintes critérios fixos:

1. Frequência e pontualidade;
2. Participação nas aulas;
3. Entrega de atividades;
4. Organização e material;
5. Comportamento e respeito às normas;
6. Relacionamento com colegas;
7. Autonomia.

Os critérios não podem ser cadastrados ou alterados pelos usuários.

### RF08 — Edição de avaliação

O usuário autenticado deve poder editar sua avaliação enquanto o conselho estiver aberto.

### RF09 — Restrição de avaliação

O sistema deve permitir apenas uma avaliação de cada usuário para cada aluno dentro de um mesmo conselho.

### RF10 — Fechamento e bloqueio

Qualquer conta autenticada pode fechar o conselho; após o fechamento, nenhuma avaliação poderá ser alterada.

### RF11 — Listagem de alunos

O sistema deve apresentar os alunos da turma no conselho atual, mostrando sua média e situação.

### RF12 — Filtro de alunos

O sistema deve permitir filtrar os alunos por:

* Todos;
* Avaliados;
* Pendentes;
* Em atenção.

### RF13 — Busca de alunos

O sistema deve permitir pesquisar um aluno pelo nome.

### RF14 — Média por critério

O sistema deve calcular a média de cada critério considerando as avaliações realizadas pelos professores.

### RF15 — Média geral do aluno

O sistema deve calcular a média geral do aluno a partir das médias dos sete critérios.

### RF16 — Identificação de alunos em atenção

O sistema deve identificar automaticamente como "Em atenção" todo aluno que apresentar média geral **menor que 2,5**.

### RF17 — Painel do conselho

O sistema deve apresentar um painel com:

* Média geral da turma;
* Média da turma por critério;
* Quantidade de alunos avaliados;
* Quantidade de alunos pendentes;
* Quantidade de alunos em atenção.

### RF18 — Ficha consolidada

O sistema deve permitir acessar uma ficha individual do aluno contendo:

* Nome;
* Turma;
* Bimestre;
* Média geral;
* Média de cada critério;
* Observações dos professores;
* Encaminhamento.

### RF19 — Observações

O sistema deve reunir na ficha do aluno as observações registradas pelos professores durante suas avaliações.

### RF20 — Encaminhamento

O sistema deve permitir que qualquer usuário autenticado defina um encaminhamento para cada aluno enquanto o conselho estiver aberto.

As opções devem ser:

* Aprovado sem ressalvas;
* Acompanhamento pedagógico;
* Conversa com responsáveis;
* Reforço em disciplina específica.

### RF21 — Encaminhamento único

Cada aluno poderá possuir somente um encaminhamento por conselho.

### RF22 — Fechamento do conselho

O sistema deve permitir que qualquer usuário autenticado feche um conselho.

Antes do fechamento, o sistema deve solicitar uma confirmação.

### RF23 — Histórico

O sistema deve armazenar os conselhos fechados e permitir sua consulta posteriormente.

### RF24 — Consulta do histórico

O usuário deve poder visualizar as informações de conselhos anteriores, incluindo avaliações, médias, observações e encaminhamentos.

### RF25 — Permissões do professor

Qualquer conta autenticada pode avaliar alunos, definir encaminhamentos e fechar um conselho aberto.

O professor deve poder:

* Abrir e fechar conselhos;
* Visualizar as turmas em que leciona;
* Visualizar os alunos dessas turmas;
* Avaliar os alunos;
* Editar suas próprias avaliações enquanto o conselho estiver aberto;
* Definir encaminhamentos enquanto o conselho estiver aberto;

O professor não deve poder:

* Alterar avaliações de outros professores;
* Alterar avaliações criadas por outros usuários.

### RF26 — Permissões do coordenador

O coordenador deve poder:

* Cadastrar turmas;
* Cadastrar alunos;
* Abrir conselhos;
* Visualizar avaliações;
* Consultar fichas dos alunos;
* Definir encaminhamentos;
* Fechar conselhos;
* Consultar o histórico.

---

# 2. Requisitos Não Funcionais

### RNF01 — Usabilidade

A interface deve ser simples, organizada e fácil de utilizar por professores e coordenadores, evitando excesso de informações nas telas.

### RNF02 — Responsividade

O sistema deve funcionar adequadamente em computadores, tablets e celulares.

### RNF03 — Desempenho

As telas devem carregar as informações do conselho de forma rápida, evitando esperas desnecessárias durante a reunião.

### RNF04 — Validação de dados

O sistema deve validar os dados antes de serem registrados.

As notas dos critérios devem aceitar somente valores entre 0 e 5.

### RNF05 — Consistência

As informações apresentadas em diferentes telas devem permanecer consistentes.

Por exemplo, a média exibida na lista de alunos deve ser a mesma apresentada na ficha individual.

### RNF06 — Integridade das avaliações

O sistema deve impedir avaliações duplicadas do mesmo professor para o mesmo aluno dentro de um conselho.

### RNF07 — Proteção do conselho fechado

Os dados de um conselho fechado devem permanecer somente para leitura, impedindo alterações posteriores.

### RNF08 — Controle de acesso

O sistema deve respeitar as permissões de cada tipo de usuário, impedindo que professores executem ações exclusivas do coordenador.

### RNF09 — Feedback ao usuário

O sistema deve informar o resultado das ações realizadas.

Exemplos:

* "Avaliação salva com sucesso."
* "Conselho fechado com sucesso."
* "Encaminhamento definido com sucesso."

### RNF10 — Tratamento de erros

Quando uma operação não puder ser realizada, o sistema deve apresentar uma mensagem clara informando o problema.

Exemplo:

**"Não foi possível carregar os dados. Tente novamente."**

### RNF11 — Estado de carregamento

Enquanto os dados estiverem sendo carregados, o sistema deve apresentar um indicador de carregamento para informar ao usuário que a operação está em andamento.

### RNF12 — Ausência de dados

Quando não houver informações para exibir, o sistema deve apresentar uma mensagem adequada.

Exemplo:

**"Nenhum aluno encontrado."**

### RNF13 — Padronização visual

Todas as telas devem seguir o mesmo padrão de cores, tipografia, botões, espaçamentos e componentes definidos no `design.md`.

### RNF14 — Acessibilidade

Os textos devem possuir contraste adequado e os elementos de interação devem ser identificáveis e fáceis de utilizar.

### RNF15 — Manutenção

O sistema deve ser organizado de forma que alterações futuras nas telas e funcionalidades possam ser realizadas sem comprometer as demais partes do sistema.

### RNF16 — API

A comunicação entre o front-end e a API deve seguir um padrão consistente para envio e recebimento das informações utilizadas pelo sistema.

### RNF17 — Resposta da API

Os dados fornecidos pela API devem possuir estrutura padronizada para que o front-end consiga utilizá-los corretamente.

### RNF18 — Segurança dos dados

O sistema deve impedir que um usuário visualize ou altere informações que não estejam disponíveis para seu perfil.

### RNF19 — Histórico

As informações de conselhos fechados devem permanecer disponíveis para consulta e não devem ser modificadas durante a visualização do histórico.

---

# 3. Regras de Negócio

### RN01 — Escala de avaliação

Todas as avaliações devem utilizar uma escala de 0 a 5:

**0 = crítico**
**5 = excelente**

### RN02 — Ponto de corte

Alunos com média geral **menor que 2,5** entram automaticamente na situação "Em atenção".

Uma média exatamente igual a 2,5 não deve ser classificada automaticamente como "Em atenção".

### RN03 — Avaliação única

Cada professor pode avaliar cada aluno apenas uma vez por conselho.

### RN04 — Edição

A avaliação pode ser editada enquanto o conselho estiver aberto.

### RN05 — Fechamento

Após o fechamento do conselho, todas as avaliações ficam somente para leitura.

### RN06 — Encaminhamento

Qualquer usuário autenticado pode definir um encaminhamento enquanto o conselho estiver aberto; cada aluno deve ter somente um encaminhamento por conselho.

### RN07 — Critérios fixos

Os sete critérios de avaliação são fixos e não podem ser cadastrados, removidos ou modificados.

### RN08 — Bimestres fixos

Os únicos bimestres disponíveis são 1º, 2º, 3º e 4º.

### RN09 — Histórico

Todo conselho fechado deve permanecer disponível no histórico.

---

# 4. Fora do Escopo

O sistema não deve implementar:

* Notas das disciplinas;
* Boletim;
* Média final;
* Decisão de aprovação ou reprovação do aluno no ano;
* Controle de frequência;
* Ata da reunião;
* Assinatura dos participantes;
* Geração de documentos.
     