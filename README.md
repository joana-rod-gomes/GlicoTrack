
# GlicoTrack | Type 2 Diabetes Management Platform

![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-7952B3?style=flat-square&logo=bootstrap&logoColor=white)
![XML/XSD](https://img.shields.io/badge/Interoperability-XML%2FXSD-007ACC?style=flat-square)
![JWT](https://img.shields.io/badge/Authentication-JWT-black?style=flat-square)
![Bruno](https://img.shields.io/badge/API%20Testing-Bruno-F4AA41?style=flat-square)
![Status](https://img.shields.io/badge/Status-Academic%20Proof%20of%20Concept-blue?style=flat-square)

## Overview

GlicoTrack is a full-stack healthcare information system
designed to support the daily management and clinical
monitoring of Type 2 Diabetes Mellitus (T2DM).

The platform centralizes nutritional information, blood
glucose readings associated with meals, insulin
administration records, physical activity, nutritional
plans and automated alerts.

It provides dedicated interfaces for patients, physicians
and administrators, combining secure role-based access,
clinical data management, automated nutritional analysis
and structured XML/XSD interoperability.

The project demonstrates the practical application of
Biomedical Engineering, Medical Informatics and Software
Engineering to chronic disease management.

<!-- Add a screenshot of the physician portal here. -->

## Academic Context

| | |
|---|---|
| Institution | Instituto Superior de Engenharia do Porto (ISEP) |
| Department | Department of Physics |
| Degree | BSc in Biomedical Engineering |
| Course | Medical Informatics |
| Completion Date | June 2026 |
| Team Size | 3 members |
| Project Type | Full-Stack Healthcare Information System |
| Application Domain | Digital Health and Chronic Disease Management |

## My Contribution

**Joana Gomes — Full-Stack Development, Physician Portal,
Authentication, Interoperability and System Design**

My main responsibilities included the complete development
of the physician portal, authentication interfaces,
password recovery, XML interoperability and system
architecture documentation.

### Physician Portal

- Developed the complete physician-facing interface.
- Implemented the assigned patient management page.
- Developed individual patient detail pages.
- Implemented clinical summaries and historical data visualization.
- Developed nutritional analysis interfaces.
- Implemented insulin administration history.
- Developed physical activity monitoring interfaces.
- Implemented meal plan management interfaces.
- Developed clinical alert visualization.
- Implemented the XML import/export interface.
- Developed physician profile management.
- Designed patient-specific sidebar navigation.
- Organized clinical and behavioral information into
  structured, role-specific interfaces.

### Authentication and Password Recovery

- Developed the login interface.
- Developed the patient registration interface.
- Implemented demonstration login shortcuts.
- Implemented email-based password recovery.
- Developed token-based password reset functionality.
- Contributed to role-based authentication and authorization.

### Clinical Data Interoperability

- Implemented XML clinical data export functionality.
- Designed and integrated XSD schemas.
- Contributed to structured clinical data validation.
- Developed the physician-facing XML data exchange interface.

### Software Architecture and Data Modeling

- Designed the overall system architecture diagram.
- Developed the entity-relationship diagram.
- Documented the interaction between the frontend,
  backend and database layers.
- Contributed to the organization of the system's
  technical documentation.

### Integration and Testing

- Contributed to frontend and backend integration.
- Connected developed interfaces to application data.
- Contributed to MongoDB data integration.
- Participated in role-based access control implementation.
- Participated in REST API testing using Bruno API Client.
- Contributed to integration and functional validation.

## Problem Statement

Type 2 Diabetes Mellitus requires continuous monitoring
of nutritional habits, physical activity, insulin
administration and other clinical indicators.

Relevant patient information is often distributed across
manual records, isolated applications and verbal reports,
making longitudinal monitoring more difficult.

GlicoTrack addresses this problem through a centralized
digital environment that allows patients to record daily
information and physicians to access structured data
from their assigned patients.

## Project Objectives

- Centralize diabetes-related clinical and behavioral data.
- Support patient self-monitoring.
- Facilitate structured physician-patient follow-up.
- Integrate food composition data from an Excel dataset.
- Automatically calculate nutritional intake.
- Support personalized weekly meal plans.
- Compare actual food consumption with active nutritional plans.
- Generate rule-based monitoring alerts.
- Implement secure role-based access control.
- Enable structured clinical data exchange through XML/XSD.

## Key Features

### Patient Portal

- Personal dashboard and recent activity summary.
- Meal registration, consultation, editing and deletion.
- Automatic nutritional calculations.
- Pre-meal blood glucose registration.
- Insulin administration tracking.
- Physical activity tracking.
- Historical data visualization.
- Clinical alert consultation.
- Weekly nutritional plan consultation.
- Personal profile management.

### Physician Portal

- Assigned patient management.
- Individual clinical summaries.
- Patient-specific historical data consultation.
- Nutritional intake analysis over selected periods.
- Comparison between actual intake and prescribed meal plans.
- Insulin administration history.
- Physical activity analysis.
- Clinical alert monitoring.
- Creation, editing and suspension of weekly meal plans.
- Nutritional objective definition.
- Clinical data import and export using XML.
- Physician profile management.

### Administration Portal

- Administrative dashboard.
- User account management.
- User role and status management.
- Physician-patient association management.
- User search, filtering and pagination.
- Role and permission management.
- System security logs and audit information.

## Technology Stack

| Category | Technology | Application |
|---|---|---|
| Frontend | Angular | Component-based web application |
| Programming | TypeScript | Frontend and backend development |
| Markup | HTML5 | Interface structure |
| Styling | CSS3 | Interface styling |
| UI Framework | Bootstrap | Responsive user interfaces |
| Backend | Node.js | Server-side runtime |
| API Framework | Express.js | REST API development |
| Communication | HTTP / JSON | Client-server data exchange |
| Database | MongoDB | Document-oriented data persistence |
| ODM | Mongoose | Database schemas and validation |
| Authentication | JWT | Token-based authentication |
| Password Security | bcrypt | Password hashing |
| Authorization | RBAC | Role-based access control |
| Email | SMTP | Password recovery emails |
| Interoperability | XML | Structured clinical data exchange |
| Schema Definition | XSD | XML document structure and validation |
| XML Validation | libxmljs2 / libxml2 | XML schema validation |
| XML Parsing | fast-xml-parser | XML document processing |
| Data Import | Microsoft Excel | Nutritional dataset integration |
| API Testing | Bruno API Client | REST API testing and validation |
| Version Control | Git / GitHub | Source code management |
| Package Management | npm | Dependency management |

## System Architecture

GlicoTrack follows a modular, three-tier client-server
architecture separating presentation, application logic
and data persistence.

```mermaid
flowchart TD
    P[Patient]
    M[Physician]
    A[Administrator]

    P --> FE
    M --> FE
    A --> FE

    subgraph Presentation Layer
        FE[Angular Web Application]
        UI[Role-Based Interfaces]
        G[Authentication Guards]
        I[HTTP Interceptor]

        FE --> UI
        FE --> G
        FE --> I
    end

    I -->|HTTP / JSON / JWT| API

    subgraph Application Layer
        API[Node.js / Express REST API]
        AUTH[Authentication and Authorization]
        SERVICE[Business Logic]
        NUT[Nutritional Analysis]
        ALERT[Alert Engine]
        XML[XML / XSD Processing]
        ODM[Mongoose]

        API --> AUTH
        AUTH --> SERVICE
        SERVICE --> NUT
        SERVICE --> ALERT
        SERVICE --> XML
        SERVICE --> ODM
    end

    ODM --> DB[(MongoDB)]
    EXCEL[Excel Nutritional Dataset] --> SERVICE
    XSD[XSD Schemas] --> XML
    XML --> DOC[Clinical XML Documents]
    AUTH --> SMTP[Email Service]
```

### Architectural Design

- Presentation layer: Angular, TypeScript, HTML and CSS.
- Application layer: Node.js and Express REST API.
- Persistence layer: MongoDB and Mongoose.
- Security layer: JWT authentication and role-based authorization.
- Interoperability layer: XML generation, parsing and XSD validation.

This separation improves maintainability, modularity,
independent testing and future extensibility.

<!-- Original architecture diagram from the academic report:
![System Architecture](docs/diagrams/system-architecture.png)
-->

## Data Modeling

The platform uses a structured document-oriented data
model to represent clinical and behavioral information.

The main domain entities include:

- Users
- Patients
- Physicians
- Foods
- Meals
- Insulin administrations
- Physical activities
- Meal plans
- Alerts

The data model supports patient ownership, physician-patient
associations, nutritional data aggregation and longitudinal
clinical history.

MongoDB collections and Mongoose schemas are used to define
data structures, references and validation rules.

<!-- Original entity-relationship diagram:
![Entity Relationship Diagram](docs/diagrams/entity-relationship.png)
-->

## Core Algorithms

### 1. Nutritional Intake Calculation

The system calculates nutritional intake using food
composition values stored per 100 grams and the actual
quantity consumed by the patient.

For each food item:

```text
Consumed nutrient =
Nutrient per 100 g × Consumed quantity (g) / 100
```

The calculated values are aggregated across all food items
in a meal.

The system processes:

- Energy (kcal)
- Carbohydrates
- Sugars
- Protein
- Fat
- Fiber

Nutritional values can be aggregated across daily, weekly,
four-week and annual periods.

### 2. Nutritional Plan Comparison

The system compares actual nutritional intake with the
meal plan applicable to the selected patient and date.

The algorithm:

1. Identifies the patient and selected date.
2. Finds the nutritional plan active on that date.
3. Identifies the corresponding day of the week.
4. Aggregates the patient's registered nutritional intake.
5. Compares consumption against nutritional objectives.
6. Presents differences and generates applicable alerts.

This date-based approach prevents comparisons with
outdated or future nutritional plans.

### 3. Rule-Based Alert Generation

The alert engine processes patient records and identifies
predefined monitoring conditions.

Implemented alert categories include:

- Excessive carbohydrate intake.
- Excessive sugar intake.
- Excessive caloric intake.
- Food items classified as less suitable for diabetes.
- Nutritional plan deviations.
- Missing insulin administration records.
- Missing physical activity records.

```mermaid
flowchart TD
    A[Patient Record Created or Updated]
    A --> B[Validate Input]
    B --> C[Calculate Nutritional Totals]
    C --> D[Persist Record]
    D --> E[Evaluate Alert Rules]
    E --> F{Alert Applicable?}
    F -->|Yes| G[Create or Update Alert]
    F -->|No| H[Remove Obsolete Alert if Present]
    G --> I[Update Patient Analysis]
    H --> I
```

These alerts are based on application rules and have
not been clinically validated.

Missing records do not necessarily indicate that a
patient failed to administer insulin or perform
physical activity.

### 4. Duplicate Alert Prevention

The system identifies equivalent alerts using information
such as patient, alert type and reference date.

Existing alerts are checked before new alerts are created.

Database-level constraints reinforce duplicate prevention,
reducing redundant notifications and maintaining
consistency when records are edited or reprocessed.

### 5. Nutritional Dataset Integration

Food composition data is imported from an Excel dataset.

The import process:

1. Reads nutritional food records.
2. Interprets relevant nutritional attributes.
3. Normalizes the information.
4. Converts records into database-compatible documents.
5. Stores food records in MongoDB.

The imported data is used for meal registration,
nutritional calculations and weekly meal planning.

### 6. Dynamic Meal Plan Management

Meal plans are organized by day of the week and contain
individual meals, foods, quantities, nutritional
objectives and validity periods.

The system automatically determines plan status based
on its start date, end date and suspension status.

Supported states:

- Scheduled
- Active
- Completed
- Suspended

This ensures that nutritional analysis uses the
appropriate plan for the selected date.

## Clinical Data Interoperability

GlicoTrack implements structured clinical data exchange
using XML and XSD.

Physicians can select:

- Patient
- Date range
- Clinical data categories

Supported export categories include:

- Meals
- Insulin administrations
- Physical activities
- Alerts
- Meal plans

The system generates structured XML documents and validates
them against predefined XSD schemas.

External XML documents are subjected to structural and
semantic validation before data persistence.

Duplicate records are identified to prevent repeated
importation of equivalent data.

### XML Validation Workflow

```mermaid
flowchart TD
    A[XML Document]
    A --> B[libxml2 / XSD Validation]
    B --> C{Valid Structure?}
    C -->|No| D[Reject Document]
    C -->|Yes| E[Clinical Business Rule Validation]
    E --> F{Valid Data?}
    F -->|No| D
    F -->|Yes| G[Duplicate Record Detection]
    G --> H[Persist Accepted Records]
    H --> DB[(MongoDB)]
```

### Available XSD Schemas

| Schema | Purpose |
|---|---|
| glycotrack-export.xsd | Physician clinical data export |
| patient-report.xsd | Complete patient report |

Schema location:

```text
backend/src/xsd/
```

Example XML files:

```text
backend/examples/xml/
├── exemplo-valido.xml
└── exemplo-invalido.xml
```

The current implementation uses project-specific XML schemas.

Integration with external clinical systems and adoption
of HL7 FHIR are future development objectives.

## Security and Access Control

The platform implements security mechanisms appropriate
to its academic proof-of-concept scope.

| Mechanism | Implementation |
|---|---|
| Authentication | JSON Web Tokens |
| Password Protection | bcrypt hashing |
| JWT Expiration | 12 hours |
| Authorization | Role-based access control |
| Patient Access | Data ownership verification |
| Physician Access | Assigned patient verification |
| Password Recovery | Hashed, expiring recovery tokens |
| Recovery Token Expiration | 1 hour |
| Secret Management | Environment variables |
| Frontend Access | Angular authentication guards |
| HTTP Requests | Angular interceptor |
| Audit Information | System activity logs |

Additional measures:

- Public registration creates patient accounts only.
- Password hashes are excluded from queries by default.
- Password recovery tokens are not written to logs.
- Backend authorization is enforced independently of
  frontend interface restrictions.
- Clinical information access is restricted according
  to user responsibilities.

Production deployment would require further security,
privacy, audit and data protection measures.

## Application Screenshots

<!-- Uncomment each image after adding the corresponding
file to docs/screenshots/.

### Login and Authentication

![Login Page](docs/screenshots/login.png)

![Patient Registration](docs/screenshots/registration.png)

![Password Recovery](docs/screenshots/password-recovery.png)

### Physician Portal — My Patients

![Assigned Patients](docs/screenshots/physician-patients.png)

### Physician Portal — Clinical Overview

![Patient Overview](docs/screenshots/clinical-overview.png)

### Physician Portal — Nutritional Analysis

![Nutritional Analysis](docs/screenshots/nutritional-analysis.png)

### Physician Portal — Insulin Administration

![Insulin History](docs/screenshots/insulin-history.png)

### Physician Portal — Physical Activity

![Physical Activity](docs/screenshots/physical-activity.png)

### Physician Portal — Meal Planning

![Meal Plans](docs/screenshots/meal-plans.png)

![Create Meal Plan](docs/screenshots/create-meal-plan.png)

### Physician Portal — XML Interoperability

![XML Import and Export](docs/screenshots/xml-interoperability.png)

### Patient Portal

![Patient Dashboard](docs/screenshots/patient-dashboard.png)

### Administration Portal

![Administrator Dashboard](docs/screenshots/admin-dashboard.png)

-->

## API Reference

The backend exposes a REST API for communication with
the Angular frontend.

| Resource | Base Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Users | `/api/users` |
| Patients | `/api/pacientes` |
| Meals | `/api/refeicoes` |
| Physical Activity | `/api/atividades` |
| Insulin | `/api/insulina` |
| Alerts | `/api/alertas` |
| Meal Plans | `/api/planos-refeicoes` |
| Physician Patients | `/api/medico/pacientes` |
| XML Export | `/api/medico/exportacao-xml` |

Clinical endpoints require JWT authentication and
appropriate authorization.

## Project Structure

```text
GlicoTrack/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── xml/
│   │   └── xsd/
│   ├── examples/
│   │   └── xml/
│   └── .env.example
│
├── frontend-angular/
│   └── src/
│       └── app/
│           ├── core/
│           ├── shared/
│           └── pages/
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js 22 or higher
- npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/joana-rod-gomes/GlicoTrack.git
cd GlicoTrack
```

### 2. Environment Configuration

Create `backend/.env` using `backend/.env.example`
as a template.

Configure:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
```

SMTP configuration is also required to enable
password recovery.

Never commit real credentials or environment files.

### 3. Start the Backend

```bash
cd backend
npm install
npm run dev
```

Backend API:

http://localhost:8080

### 4. Start the Frontend

Open a separate terminal from the project root.

```bash
cd frontend-angular
npm install
npm start
```

Frontend application:

http://localhost:4300

### 5. Demonstration Environment

Demonstration accounts and clinical records are intended
for educational testing in a controlled environment.

Do not use real patient information or production
credentials for public demonstrations.

## Testing and Validation

### REST API Testing

Bruno API Client was used to test backend endpoints
independently of the frontend.

Testing covered operations related to:

- Authentication
- User management
- Patient management
- Meal registration
- Meal plans
- Alerts
- Clinical data export

This approach supported endpoint validation, debugging
and frontend-backend integration.

### XML Schema Validation

```bash
cd backend
npm run test:xml
```

Expected output:

```text
exemplo-valido.xml: true
exemplo-invalido.xml: false
```

### Backend Build Verification

```bash
cd backend
npm install
npm run build
```

### Frontend Build Verification

```bash
cd frontend-angular
npm install
npm run build
```

Additional technical documentation is available in:

`AUDITORIA_FINAL_GLICOTRACK.md`

## Engineering Challenges

The main technical challenges encountered during
development included:

- Implementing access restrictions for different roles.
- Restricting physicians to their assigned patients.
- Integrating data from multiple clinical modules.
- Aggregating nutritional information across time periods.
- Comparing patient records with date-specific meal plans.
- Maintaining consistency between records and alerts.
- Preventing duplicate alerts and imported records.
- Validating XML documents against XSD schemas.
- Integrating the frontend, REST API and database.

## Results and Outcomes

The project resulted in a functional academic proof
of concept for Type 2 Diabetes management.

Implemented outcomes include:

- Three role-specific user portals.
- Persistent clinical and behavioral data management.
- CRUD operations across core clinical entities.
- Automated nutritional calculations.
- Weekly nutritional plan management.
- Date-specific nutritional comparison.
- Rule-based clinical monitoring alerts.
- Duplicate alert prevention.
- Excel-based nutritional dataset integration.
- XML import and export with XSD validation.
- Authentication and role-based authorization.
- Email-based password recovery.
- REST API testing using Bruno.

GlicoTrack demonstrates how software engineering
technologies can be integrated into a biomedical
engineering solution to organize information relevant
to chronic disease management.

## Current Limitations

- Dependence on manual patient data entry.
- No direct integration with glucose monitoring devices.
- No wearable device integration.
- No clinical validation of alert rules.
- Project-specific XML schemas rather than HL7 FHIR.
- No direct integration with external clinical systems.
- Further security and privacy measures required for
  production use.
- Further formal testing and clinical evaluation required.

No clinical effectiveness or production-readiness
claims are made.

## Future Development

- Continuous glucose monitoring (CGM) integration.
- Wearable device integration.
- Personalized patient-specific alert thresholds.
- HL7 FHIR interoperability.
- Mobile application development.
- Clinically validated artificial intelligence techniques.
- Formal automated testing.
- Additional security and access auditing mechanisms.
- Consent and data lifecycle management.
- Clinical usability and validation studies.

## Skills Demonstrated

- Full-Stack Web Development
- Biomedical Engineering
- Medical Informatics
- Healthcare Information Systems
- Software Architecture
- REST API Integration
- NoSQL Database Modeling
- Entity-Relationship Modeling
- Clinical Data Management
- Healthcare Data Interoperability
- XML and XSD Validation
- Authentication and Authorization
- Role-Based Access Control
- Nutritional Data Analysis
- API Testing and Debugging
- Technical Documentation
- Collaborative Software Development

## Project Team

GlicoTrack was developed as a collaborative academic
project by three Biomedical Engineering students.

| Team Member | Main Responsibilities |
|---|---|
| Joana Gomes | Physician portal, authentication, password recovery, XML export, XSD integration, system architecture, entity-relationship modeling, integration and API testing |
| Margarida Rebecchi | Administration portal, user management, physician-patient associations, XML/XSD collaboration, backend integration and testing |
| Raquel Rosas | Patient portal, meal registration, insulin and physical activity tracking, patient alerts, backend integration and testing |

## Disclaimer

GlicoTrack was developed exclusively for academic and
educational purposes.

It is a functional proof of concept and is not a
certified medical device.

Its monitoring rules have not been clinically validated.

The platform is not intended to replace professional
medical advice, diagnosis, treatment or clinical
decision-making.

Real-world clinical use would require further clinical
validation, security assessment, formal testing,
data protection compliance and appropriate regulatory
evaluation.

## Contact and Portfolio

**Joana Gomes**

BSc in Biomedical Engineering — ISEP

MSc Student in Biomedical Engineering — FEUP / ICBAS

[GitHub](https://github.com/joana-rod-gomes) |
[Engineering Portfolio](https://joana-rod-gomes.github.io)

---

Academic project completed in June 2026.

Biomedical Engineering · Medical Informatics ·
Digital Health · Full-Stack Software Development
