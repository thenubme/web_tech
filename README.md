# Vaultly — Secure Password Manager

A modern, secure **web-based password manager** built with **React**, **TypeScript**, **Material UI**, and **Firebase**.

## Tech Stack

- **React 19** with TypeScript
- **Material UI (MUI) v7** for UI components
- **Firebase** (Auth + Firestore) for authentication and data storage
- **WebCrypto API** for AES-256-GCM client-side encryption
- **React Router v7** for navigation
- **Create React App** (react-scripts) for build tooling

## Pages (8)

1. **Landing** (`/`) — Hero, features grid, CTA
2. **Login** (`/login`) — Email/password + Google sign-in
3. **Register** (`/register`) — Account creation with password strength meter
4. **Forgot Password** (`/forgot-password`) — Password reset via email
5. **Dashboard** (`/dashboard`) — Encrypted vault with categories, search, add/delete credentials
6. **Generator** (`/generator`) — Customizable password generator with strength analysis
7. **Settings** (`/settings`) — Account info, security details, preferences
8. **Admin** (`/admin`) — User management, vault stats, role management

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

## Security

- **Zero-knowledge encryption** — all data encrypted client-side with AES-256-GCM
- **PBKDF2 key derivation** with 600,000 iterations
- Master password never leaves the device
- Firebase Auth for secure authentication with MFA support

