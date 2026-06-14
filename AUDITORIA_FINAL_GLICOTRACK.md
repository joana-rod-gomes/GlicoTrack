# Auditoria Final GlicoTrack

Data da auditoria: 14 de junho de 2026

## 1. Resumo Geral

O projeto está funcional, compila sem erros TypeScript e cobre os requisitos académicos centrais: Web API, cliente Angular, MongoDB/Mongoose, autenticação, perfis, CRUD clínico, regras de negócio e exportação/importação XML.

Estado global: **aceitável para entrega, com confirmação manual final recomendada no computador da apresentação**.

- [OK] `backend`: `npx tsc --noEmit`
- [OK] `frontend-angular`: `npm run build`
- [OK] Backend arrancou, ligou à base MongoDB e abriu a porta `8080`.
- [OK] Frontend arrancou e respondeu HTTP `200` em `http://localhost:4300`.
- [OK] `ng test --watch=false`: 2 testes passaram.
- [OK] A validação XSD usa `libxmljs2`/libxml2 na exportação e importação de XML.
- [MÉDIO] `npm audit --omit=dev`: backend com 2 vulnerabilidades moderadas transitivas via `exceljs/uuid`; a correção proposta exige downgrade incompatível do `exceljs`. Frontend de produção com 0 vulnerabilidades.

## 2. Pontos Fortes

- Middleware centralizado para JWT, roles e acesso a pacientes.
- Paciente limitado aos próprios dados; médico limitado aos pacientes associados.
- Guards Angular e interceptor JWT configurados.
- Passwords com bcrypt e JWT com expiração de 12 horas.
- Serviços reutilizáveis para nutrição, alertas, histórico e planos.
- Comparação diária procura plano cuja data inclui o dia selecionado, ignora suspensos e escolhe o mais recente.
- Regras de domínio: alertas nutricionais, planos semanais, classificação alimentar, atividade e insulina.
- Exportação XML inclui dados reais; importação valida dados e ignora duplicados.
- Dados alimentares INSA presentes em `backend/data/insa_tca.xlsx`.

## 3. Problemas Críticos Encontrados E Corrigidos

- [CRÍTICO][CORRIGIDO] `POST /api/auth/register` permitia criação pública de `admin` ou `medico`. Agora aceita apenas `paciente`.
- [CRÍTICO][CORRIGIDO] Hashes de password podiam ser selecionados/devolvidos por consultas comuns. `password` passou a `select: false`; login e alteração selecionam-no explicitamente.
- [ALTO][CORRIGIDO] Reset de password concluído não enviava resposta HTTP de sucesso.
- [ALTO][CORRIGIDO] Tokens de recuperação não tinham expiração. Agora expiram após uma hora e têm índice TTL.
- [ALTO][CORRIGIDO] Recuperação revelava se um email existia e imprimia links/token no terminal.
- [ALTO][CORRIGIDO] Updates com `findByIdAndUpdate` não executavam sempre validadores Mongoose.
- [OK] A exportação XML do médico valida automaticamente o XML gerado contra o XSD antes da resposta.
- [CRÍTICO][CORRIGIDO] `ts-node` não reconhecia tipos globais Node devido a `"types": []`; `npm run dev` podia falhar ao carregar módulos. Alterado para `"types": ["node"]`.
- [ALTO][CORRIGIDO] A rota de edição de atividade do paciente não recebia o parâmetro `:id`.
- [ALTO][CORRIGIDO] A página de logs administrativos estava ignorada pelo Git e a rota importava um ficheiro inexistente.
- [MÉDIO][CORRIGIDO] O backend forçava resolvedores DNS públicos, podendo impedir a ligação MongoDB em algumas redes.

## 4. Problemas Médios

- [MÉDIO] Muitas rotas devolvem formatos diferentes (`error`, `message`, arrays diretos), sem padrão `{ success, message, data }`.
- [MÉDIO] Algumas respostas de erro devolvem `error.message`, podendo revelar detalhes de validação/MongoDB.
- [MÉDIO] `MedicoPacienteRoutes.ts` concentra demasiada lógica e tem cerca de 49 KB; é defensável para entrega, mas deve ser dividido em controllers/services no futuro.
- [MÉDIO] Existem duas superfícies XML (`patientReport` e `glycoTrackExport`), o que deve ser explicado na apresentação.
- [MÉDIO] Não existe suite automatizada de integração; `npm test` do backend executa agora a verificação TypeScript.
- [OK] As contas e os dados demo foram confirmados na base usada na apresentação. O seed pontual foi removido após utilização para não ficar código temporário na entrega.
- [MÉDIO] O XSD `glycotrack-export.xsd` usa `xs:anyType` nas entidades clínicas, reduzindo a força do contrato.

## 5. Melhorias Opcionais

- [BAIXO] Migrar gradualmente de routes extensas para routes → controllers → services → models.
- [BAIXO] Criar helpers comuns de resposta e tratamento global de erros.
- [BAIXO] Adicionar testes de integração para autorização e XML.
- [BAIXO] Mover a URL centralizada da API Angular para configuração por ambiente.
- [BAIXO] Rever textos antigos com problemas de codificação/mojibake.

## 6. Checklist Dos Requisitos

| Requisito | Estado | Evidência |
|---|---|---|
| Web API | [OK] | Express em `backend/server.ts` |
| Cliente Web | [OK] | Angular em `frontend-angular` |
| Modelo estruturado | [OK] | Models Mongoose |
| XML/XSD | [OK] | Exportação, importação e validação automática com libxml2 |
| Autenticação | [OK] | JWT + bcrypt |
| Permissões por perfil | [OK] | Middleware, roles, guards e associação médico-paciente |
| CRUD principal | [OK] | Rotas das entidades clínicas |
| Persistência | [OK] | MongoDB/Mongoose |
| Validações | [OK] | Schemas, serviços e validação de pedidos |
| Exportação XML | [OK] | Endpoints gerais e do médico |
| XSD definido | [OK] | `backend/src/xsd/` |
| XML validado | [OK] | XML exportado e importado validado contra o XSD real através de libxml2 |

## 7. Checklist De Segurança

- [OK] Passwords com hash.
- [OK] Password excluída das consultas por defeito.
- [OK] JWT expira em 12 horas.
- [OK] Middleware `verifyToken` e autorização por role.
- [OK] Guards e interceptor Angular.
- [OK] Paciente não acede a outro paciente por alteração de ID.
- [OK] Médico limitado aos pacientes associados.
- [OK] Admin protegido no backend e frontend.
- [OK] Registo público limitado a paciente.
- [OK] Tokens reset com hash, uso único e expiração de uma hora.
- [OK] `.env` ignorado e `.env.example` sem credenciais reais.
- [MÉDIO] Uniformizar mensagens internas ainda expostas por algumas rotas.
- [OK] CORS limitado à origem configurada e às portas locais de desenvolvimento.

## 8. Checklist XML/XSD

- [OK] Endpoint de exportação: `/api/export/paciente/:id/xml`.
- [OK] Área do médico: `/api/medico/exportacao-xml/gerar`.
- [OK] Dados reais do paciente e dados clínicos.
- [OK] XSD em `backend/src/xsd/`.
- [OK] Exemplos XML válido/inválido.
- [OK] Validação automática antes de devolver exportação do médico.
- [OK] Validação XML Schema real com `libxmljs2`/libxml2 na exportação e importação.
- [OK] Script `cd backend && npm run test:xml` confirma exemplo válido `true` e inválido `false`.
- [OK] Exportação real do paciente demo Miguel Silva gerada em memória e validada contra `glycotrack-export.xsd`.
- [OK] Resultado e erros de validação apresentados no frontend.
- [OK] Importação valida estrutura, datas, enums, números e duplicados.

## 9. Checklist CRUD

| Entidade | C | R | U | D/Suspender | Auth/permissões | Frontend/demo |
|---|---:|---:|---:|---:|---|---|
| Refeição | Sim | Sim | Sim | Sim | Paciente próprio/admin; médico lê área clínica | Sim |
| Atividade física | Sim | Sim | Sim | Sim | Paciente próprio/admin; médico lê | Sim |
| Insulina | Sim | Sim | Sim | Sim | Paciente próprio/admin; médico lê | Sim |
| Plano alimentar | Sim | Sim | Sim | Sim + suspender | Médico associado/admin; paciente lê | Sim |
| Alimento | Sim | Sim | Sim | Sim | Escrita admin; leitura autenticada | Parcial/admin |
| Paciente | Sim | Sim | Sim | Sim | Admin; paciente próprio; médico associado | Sim |
| Médico | Sim | Sim | Sim | Sim | Admin | Sim/admin |
| Utilizador/admin | Sim | Sim | Sim | Desativar/apagar | Admin | Sim |
| Alertas | Sim/automático | Sim | Sim | Sim | Médico associado/admin; paciente lê próprios | Sim |

## 10. Checklist De Permissões

- [OK] Paciente só cria/edita/apaga refeições, atividades e insulina próprias.
- [OK] Médico só consulta e gere dados de pacientes associados.
- [OK] Médico não cria contas ou acede à área admin.
- [OK] Admin gere utilizadores, médicos, pacientes e alimentos.
- [OK] Exportação verifica acesso ao paciente.
- [OK] Planos verificam associação médico-paciente.
- [OK] Frontend esconde áreas por guard; backend mantém a autoridade final.

## 11. Ficheiros Alterados E Justificação

- `backend/src/models/user.ts`: password excluída por defeito; email/nome normalizados.
- `backend/src/models/passwordResetToken.ts`: expiração e TTL.
- `backend/src/routes/AuthRoutes.ts`: bloqueio de roles públicas, seleção explícita de password, reset seguro.
- `backend/src/routes/UserRoutes.ts`: validação pública, remoção de duplicações e updates limitados.
- `backend/src/routes/*Routes.ts`: `runValidators` nos updates principais.
- `backend/src/routes/MedicoPacienteRoutes.ts`: remoção de logs sensíveis.
- `backend/src/routes/MedicoExportacaoXmlRoutes.ts`: validação XSD automática na exportação e importação.
- `backend/src/xml/validateXmlAgainstXsd.ts`: validação XML Schema real com `libxmljs2`/libxml2.
- `backend/src/scripts/testXmlXsd.ts`: teste automatizado dos exemplos XML válido e inválido.
- `backend/src/routes/SecurityLogRoutes.ts`: remoção de log de teste.
- `backend/src/services/passwordResetMailer.ts`: não expõe token reset no terminal.
- `backend/server.ts`: CORS limitado e tratamento genérico de erros não capturados.
- `backend/server.ts`: removida alteração global dos resolvedores DNS; usa a configuração normal do sistema.
- `backend/auth/VerifyToken.ts`: removido alias legado sem utilizações.
- `backend/debug-db.js`: removido por ser script de diagnóstico abandonado.
- `backend/.env.example`: configuração de entrega sem credenciais reais.
- `backend/package.json` e `backend/tsconfig.json`: scripts de validação/arranque e tipos Node compatíveis com `ts-node`.
- `frontend-angular/package.json`: `npm start` alinhado com porta 4300.
- `frontend-angular/src/app/pages/admin/users/users.component.ts`: password mascarada e role imutável na edição.
- `frontend-angular/src/app/pages/admin/logs/logs.component.ts`: página de auditoria restaurada e alinhada com o schema backend.
- `frontend-angular/src/app/core/services/paciente.service.ts`: URL da API centralizada no `ApiService`.
- `frontend-angular/src/app/app.routes.ts`: rota de edição de atividade corrigida para receber o ID.
- `frontend-angular/src/app/pages/medico/exportacao-xml/*`: mostra o resultado da validação XML/XSD.
- `frontend-angular/src/app/shared/utils/atividade-fisica-recomendacoes.ts`: rótulo de quatro semanas corrigido.
- `README.md`: instruções completas de instalação, demo e entrega.

## 12. Comparação Refeição Vs Plano Em Vigor

[OK] A implementação usa `getPlanoEmVigorNaData`, verifica `dataInicio <= data <= dataFim`, ignora `suspenso`, ordena por início/criação e usa o dia semanal/data correspondente. Quando não existe plano, o frontend apresenta “Sem plano ativo para comparar nesta data.”

## 13. Como Correr

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend-angular
npm install
npm start
```

Configurar primeiro `backend/.env` a partir de `backend/.env.example`.

## 14. O Que Mostrar Na Apresentação

1. Login dos três perfis e separação de áreas.
2. Paciente cria/edita/apaga refeição, atividade e insulina.
3. Médico vê apenas pacientes associados e abre histórico alimentar por dia.
4. Escolher um dia dentro do plano e mostrar comparação/alertas.
5. Mostrar estado ativo, agendado, finalizado e suspenso dos planos.
6. Exportar XML, mostrar resultado válido e descarregar XSD.
7. Importar exemplo válido e rejeitar exemplo inválido.
8. Admin gere utilizadores e consulta logs.

## 15. Confirmação Manual Antes Da Demo

- [x] Backend e frontend: `npm install` concluído a partir dos lockfiles.
- [x] Backend abriu a porta `8080` após ligar ao MongoDB.
- [x] Frontend abre em `http://localhost:4300`.
- [x] As três credenciais demo funcionam.
- [x] Médico demo tem pacientes associados.
- [x] Pacientes demo têm refeições, insulina, atividades, alertas e plano.
- [ ] Existe um dia dentro do plano e outro com excesso de hidratos/calorias.
- [ ] Recuperação de password envia email com SMTP configurado.
- [ ] Exportação XML contém dados e aparece como válida.
- [x] Exemplos válido/inválido têm o resultado esperado.
- [ ] Confirmar que o ZIP não contém `.env`, `node_modules` ou `dist`.
