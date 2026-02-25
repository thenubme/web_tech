📄 SRS – VERSION 1: FEATURE-BASED STRUCTURE
1. Introduction
1.1 Purpose

This SRS defines the software requirements for Vaultly, a secure password manager web application. It describes all functional and non-functional requirements needed for development, testing, and verification.

1.2 Scope

Vaultly will allow users to:

securely store login credentials,

generate strong passwords,

autofill forms,

sync data across devices,

and manage password health.

The system will use modern UI/UX frameworks and secure cryptography.

1.3 Definitions

User: Person accessing Vaultly

Vault: User’s encrypted credential store

MFA: Multi-Factor Authentication

2. Overall Description
2.1 Product Perspective

Vaultly will be a web application, accessible through browsers. The design will support progressive enhancement and future mobile integration.

2.2 Assumptions

Users have internet access

Users are familiar with basic login systems

3. Functional Requirements
3.1 User Authentication

FR1.1 — Users must register with email and master password.

FR1.2 — Login with secure authentication and MFA (TOTP/WebAuthn).

FR1.3 — Password reset via secure email token.

3.2 Vault Management

FR2.1 — Create, update, delete credentials.

FR2.2 — Encrypted vault sync via secure API.

FR2.3 — Local encryption/decryption using AES-256 or Argon2.

3.3 Password Generator

FR3.1 — Generate passwords with customizable rules (length, charset).

FR3.2 — Provide preset templates (e.g., “High-security”, “Site-compliant”).

3.4 Autofill & Browser Integration

FR4.1 — Browser extensions detect login fields and suggest matches.

FR4.2 — Prompt for auto-fill approval.

4. Non-Functional Requirements
4.1 Security

NFR1.1 — Zero-knowledge encryption model.

NFR1.2 — HTTPS required for all communication.

NFR1.3 — Regular encryption algorithm reviews.

4.2 Performance

NFR2.1 — Load Vault dashboard within 2s.

4.3 UI/UX

The application UI will be built with:

UI framework: React or Vue

CSS: TailwindCSS or Material UI

Must follow WCAG accessibility standards.

Responsive design for desktop and tablet.

5. Technology Stack (Suggested)

Frontend: React 18+ or Vue 3

Backend: Node.js with Express

Database: PostgreSQL

Authentication: OAuth 2.0 / JWT

Encryption: libsodium / WebCrypto API

6. Interface Requirements
6.1 User Interface

Login screen

Vault list and detail screens

Password generator modal

Security dashboard

6.2 APIs

Secure REST-ful APIs for vault sync:

POST /login

GET /vault

POST /vault/item

7. Quality Assurance
7.1 Test Criteria

Unit tests for UI logic

Integration tests for API

Security audit passes

📄 SRS – VERSION 2: USE-CASE & MODULE-DRIVEN STRUCTURE
1. Introduction
1.1 Purpose

Defines software requirements for Vaultly focusing on software components and use cases for development clarity.

1.2 Document Conventions

The word shall means a requirement.

UI shall refer to modern web UI tech.

2. System Overview

Vaultly shall enable secure credential management via web interfaces, synchronized across devices, using modern cryptography and intuitive UX.

3. Use Cases
3.1 UC01 – User Registration

Actors: New user
Precondition: User has email
Flow:

User enters email & master password

System validates and creates encrypted key

System sends email confirmation

Postcondition: Account created securely

3.2 UC02 – Credential Storage

Actors: Logged-in user
Flow:

User adds a new credential

UI validates input

Encryption module encrypts data locally

Backend persists encrypted data

Success: Credential stored

3.3 UC03 – Password Generation

Actors: Logged-in user
Flow:

User opens generator

Selects rules (length, symbols)

System produces a random password

UI allows copy or save

4. System Components
4.1 UI Layer

Framework: React or Vue
UX Tools: TailwindCSS or Material UI
Requirements:

Responsive layouts

Accessible controls

4.2 Encryption Module

Description:
Handles all cryptographic operations locally before data is stored:

Key derivation with Argon2

Encryption with AES-GCM

Functional Requirements:

Must never send unencrypted data to server.

4.3 API Layer

Standard: REST
Security: JWT with refresh tokens
Endpoints:

/auth/*

/vault/*

5. Detailed Requirements
5.1 Authentication

MFA support for TOTP & WebAuthn

Password hashing with Argon2

5.2 Storage

Encrypted credentials stored in PostgreSQL

Backups encrypted at rest

6. UI/UX Requirements

Vaultly UI shall:

Provide clear password health indicators

Use front-end routing via React Router or Vue Router

Include modals with ARIA labels (accessibility)

7. Performance Requirements

Vault list shall load within 1s

Generator result under 200ms

8. Security Requirements

Enforce HTTPS

Zero-trust encryption model

Content Security Policy (CSP) headers

9. Traceability Matrix
Requirement	Section
Secure Login	5.1
Password Generation	5.2
Encryption	4.2
Responsive UI	6