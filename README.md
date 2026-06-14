# GlicoTrack

Plataforma web académica para acompanhamento de diabetes, com áreas separadas para paciente, médico e administrador. Inclui registo clínico, planos alimentares, alertas, histórico, autenticação por JWT e interoperabilidade XML/XSD.

## Tecnologias

- Backend: Node.js, Express, TypeScript, MongoDB/Mongoose
- Frontend: Angular, TypeScript, Bootstrap
- Interoperabilidade: XML, XSD, `libxmljs2`/libxml2 e `fast-xml-parser`
- Segurança: bcrypt, JWT, guards, interceptor e autorização por perfil

## Estrutura

```text
backend/
  src/models/       modelos Mongoose
  src/routes/       API e controlo HTTP
  src/services/     regras de negócio reutilizáveis
  src/middleware/   autenticação e permissões
  src/xml/          geração, importação e validação XML
  src/xsd/          esquemas XSD
  examples/xml/     exemplos válido e inválido
frontend-angular/
  src/app/core/     guards, interceptor e serviços
  src/app/shared/   modelos, componentes e utilitários
  src/app/pages/    páginas por perfil
```

## Configuração

Requisitos: Node.js 22 ou superior, npm e acesso a MongoDB.

1. Copiar `backend/.env.example` para `backend/.env`.
2. Preencher `MONGO_URI` e um `JWT_SECRET` longo e aleatório.
3. Para recuperação de password, preencher também as variáveis SMTP.

O `.env` contém segredos e está ignorado pelo Git.

## Executar

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend, disponível em `http://localhost:4300`:

```bash
cd frontend-angular
npm install
npm start
```

A API é usada em `http://localhost:8080`.

## Utilizadores De Demonstração

Os botões da página de login preenchem contas demo existentes na base usada na apresentação:

| Perfil | Email | Password |
|---|---|---|
| Paciente | `miguel.silva.demo@email.com` | `123Paci!` |
| Médico | `medico@glicotrack.pt` | `medico123` |
| Admin | `maria.admin@email.com` | `123Maria!` |

Estas credenciais são apenas para a base de demonstração. Devem ser removidas ou alteradas fora desse contexto.

Existem também os pacientes clínicos de demonstração **Rodrigo Gomes** e **Carla Mendes**, associados ao médico demo e preenchidos com refeições, planos alimentares, atividade física, insulina, alertas e avaliações nutricionais.

## Funcionalidades Por Perfil

- Paciente: gerir refeições, atividade física e insulina; consultar alertas, dashboard e perfil.
- Médico: consultar apenas pacientes associados, históricos e alertas; criar/gerir planos; comparar alimentação real com plano em vigor; exportar/importar XML.
- Administrador: gerir utilizadores e consultar permissões e logs de segurança.

## Endpoints Principais

| Área | Base |
|---|---|
| Autenticação | `/api/auth` |
| Utilizadores | `/api/users` |
| Pacientes | `/api/pacientes` |
| Refeições | `/api/refeicoes` |
| Atividade física | `/api/atividades` |
| Insulina | `/api/insulina` |
| Alertas | `/api/alertas` |
| Planos alimentares | `/api/planos-refeicoes` |
| Área clínica do médico | `/api/medico/pacientes` |
| XML do médico | `/api/medico/exportacao-xml` |

As rotas clínicas exigem token JWT. O backend valida também a associação médico-paciente e a propriedade dos dados.

## XML/XSD

- XSD principal da exportação do médico: `backend/src/xsd/glycotrack-export.xsd`
- Relatório completo do paciente: `backend/src/xsd/patient-report.xsd`
- Exemplos: `backend/examples/xml/exemplo-valido.xml` e `exemplo-invalido.xml`

Na interface do médico, abrir um paciente e escolher **Exportar XML**. O backend gera o XML e confirma a sua conformidade com o XSD antes de o disponibilizar. Ao importar um ficheiro XML externo, o backend valida-o com o motor libxml2 contra o ficheiro XSD real e aplica as regras clínicas antes de persistir dados.

Para testar diretamente a validação XSD usada na exportação e importação:

```bash
cd backend
npm run test:xml
```

O comando deve apresentar `exemplo-valido.xml: true` e `exemplo-invalido.xml: false`.

## Segurança

- Passwords guardadas com hash bcrypt e excluídas das consultas por defeito.
- JWT com expiração de 12 horas.
- Tokens de recuperação são guardados com hash, expiram após uma hora e não são escritos nos logs.
- Autorização é aplicada no backend; guards Angular são apenas uma camada adicional de interface.
- Registo público cria exclusivamente pacientes.

## Verificação Antes Da Entrega

```bash
cd backend
npm install
npm run test:xml
npm run build

cd ../frontend-angular
npm install
npm run build
```

Consultar também `AUDITORIA_FINAL_GLICOTRACK.md`.

## Não Incluir No ZIP Final

- `backend/.env`
- `node_modules/`
- `dist/`
- logs, ficheiros temporários ou credenciais reais
