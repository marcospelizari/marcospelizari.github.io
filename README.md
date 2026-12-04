# Developer Knowledge Base

A personal technical knowledge base built to organize and review software development concepts, notes, examples, and practical references in a simple web interface.

The content is separated into JSON files, allowing the knowledge base to grow without having to place all the content directly inside the application code.

🌐 Live site: https://marcospelizari.github.io

## ✨ Overview

This project was created as a personal study and reference tool, mainly focused on software development and backend technologies.

Instead of keeping notes scattered across different files or applications, the project provides a single interface where technical topics can be selected and reviewed.

Each topic is maintained independently, making it easier to:

- Add new subjects
- Update existing content
- Organize study material
- Review concepts quickly
- Keep the interface separated from the content

## ✅ Features

- **Dashboard home page** with real totals (modules, sections, code snippets, interview questions) and study progress per topic.
- **Three levels per topic**: Essentials (intern), Intermediate (junior) and Advanced (mid-level). Each section is a short lesson — problem, concept, how it works — followed by a common-mistake card and an interview question, with a one-line summary per topic for daily review.
- **Drills and spaced review**: a drill is unlabeled code with several hidden problems, like an interview code-analysis task. You click the lines you suspect (optional, up to 6 in every drill), then **Show answer** reveals each finding (found or missed), its explanation and a link to the section that teaches it; then you rate yourself Forgot / Hard / Easy. Drills move through five boxes (1, 3, 7, 14 and 30 days); the top box counts as known. **I remember this one** retires a drill whose code you know by heart. Each topic level links to its drills (`#/<topic>/<level>/drill`), and the **Review** page (`#/review`) runs due drills from every topic, then up to 5 new ones. The record is saved in the browser's `localStorage`, so it is per browser and not synced between devices. Every topic has drills at every level it covers (344 in all), written in the language the topic uses: Java, SQL, YAML (GitHub Actions, Kubernetes, Spring configuration, Prometheus rules), shell, Dockerfiles, POMs and stack traces; Behavioral Interviews drills are spoken answers, one sentence per line.
- **Review checklist** (`#/checklist`): the order in which to read any code under review (equality, null, errors, mutability, collections, numbers, concurrency, memory, design), with links to the sections that teach each point.
- **Section filters** (Concepts, Practice, Best Practices, Tools) and an in-page **search** that ignores case and accents.
- **Light/dark theme**, following the system preference on the first visit and remembered afterwards.
- **Responsive layout**: fixed sidebar on desktop, hamburger menu on mobile. Each sidebar group (Backend, DevOps & Infra, Architecture, Quality) collapses with a click; the choice is kept in `localStorage`, and opening a topic reopens its group.
- **Syntax highlighting** (Java, YAML, Bash, SQL, Dockerfile, XML, JSON) with a copy button.

## 🗂️ Project Structure

```text
.
├── public/
│   ├── data/
│   │   ├── essencial/      # Essentials level, one JSON per topic
│   │   ├── intermediario/  # Intermediate level, one JSON per topic
│   │   └── avancado/       # Advanced level, one JSON per topic
│   └── favicon.svg
├── src/
│   ├── index.html          # applies the theme before the first paint
│   ├── styles.css          # Tailwind + design tokens (theme colors, layout sizes)
│   └── app/
│       ├── core/           # config, topic list, models, services, utils
│       ├── layout/         # header, sidebar, main layout
│       └── features/       # home page and topic page
├── angular.json
├── package.json
└── README.md
```

### `public/data/`

Contains the knowledge base itself.

Each JSON file represents a major topic at one level and contains the content displayed by the application.

This separation allows the content to be updated without having to rewrite the page structure.

### `src/app/core/`

Shared pieces: the topic list (`data/topics.ts`), filter categories (`data/categories.ts`), site settings (`config/site.config.ts`), the content interfaces (`models/`) and the services for theme, search, mobile menu and study progress.

### `src/app/layout/`

The application shell: header (logo, search, theme switch), sidebar (topics) and the main layout.

### `src/app/features/`

The pages: the dashboard home page and the topic page (with its code block and rich-text components).

## 📚 Topics

The sidebar lists every topic, grouped by area. Each topic has up to three levels: Essentials, Intermediate and Advanced. The content is in English; URLs keep their original slugs.

| Area | Topics |
|---|---|
| Backend | Java Fundamentals, Object-Oriented Programming, Data Structures & Algorithms, Build Tools (Maven & Gradle), Databases, Spring Boot, APIs & Web Services, Messaging (Kafka & RabbitMQ) |
| DevOps & Infra | Linux & the Terminal, Networking, Version Control (Git), Docker & DevOps, Kubernetes & kubectl, Cloud Fundamentals (AWS), CI/CD, Observability |
| Architecture | System Architecture (including system design interviews), Performance & Optimization |
| Quality | Automated Testing, Debugging, Application Security, Best Practices & Clean Code, Code Smells & Refactoring |
| Career | Behavioral Interviews |

> The topic list evolves as new study material is added to the project.

## 🛠️ Technologies

The project currently uses:

- [Angular 22](https://angular.dev) (standalone components, signals, zoneless)
- TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [Prism](https://prismjs.com) for syntax highlighting
- [Vitest](https://vitest.dev) for unit tests
- JSON
- Git / GitHub

The application is intentionally lightweight and does not require a backend or database to operate.

## ▶️ Running Locally

Requirements: a recent Node.js LTS (tested with v24.21) and npm.

```bash
npm install
npm start        # development server at http://localhost:4200
```

| Command | What it does |
|---|---|
| `npm start` | Development server with live reload |
| `npm test` | Unit tests in watch mode (`npx ng test --watch=false` runs them once) |
| `npm run build` | Production build in `dist/estudos-dev/browser` |

URLs use a hash (`/#/ci-cd/essencial`) because GitHub Pages has no fallback for single-page-app routes.

## 🔄 How It Works

The application follows a simple content-driven structure:

```text
JSON files (public/data)
    ↓
Topic list (core/data/topics.ts)
    ↓
Topic selection (sidebar / home page)
    ↓
Angular components
    ↓
Rendered knowledge
```

When a topic is selected, the application loads the corresponding JSON file and renders its content in the interface.

This makes the content modular and easier to maintain.

## ➕ Adding a New Topic

To add a new topic:

1. Create a JSON file for each level the topic has, inside `public/data/essencial/`, `public/data/intermediario/` and/or `public/data/avancado/`.
2. Follow the existing JSON structure (see below).
3. Register the topic in `src/app/core/data/topics.ts`, inside the right group:

   ```ts
   {
     slug: 'kubernetes',
     label: 'Kubernetes',
     files: {
       essencial: 'essencial/kubernetes.json',
       intermediario: 'intermediario/kubernetes-intermediario.json',
       avancado: 'avancado/kubernetes-avancado.json',
     },
   },
   ```

4. Run `npm start` and verify that the content is loaded correctly.

The topic then appears automatically in the sidebar, on the home page and in the totals.

### JSON structure

```json
{
  "title": "Topic title",
  "description": "Short description shown under the title.",
  "version": "Java 21",
  "resumo": ["Summary paragraph 1.", "Summary paragraph 2."],
  "subsections": [
    {
      "id": "section-title",
      "subtitle": "Section title",
      "description": "Short section description.",
      "category": "conceitos",
      "explanation": {
        "text": "**Problem:** ...\n\n**Concept:** ...\n\n**How it works:** ...",
        "code": "git init",
        "interviewQuestion": "An interview question about this section?",
        "interviewAnswer": "A short answer you could say out loud.",
        "references": ["https://git-scm.com/doc"]
      },
      "mistake": {
        "text": "What people get wrong and why.",
        "code": "git add .   # also stages secrets"
      }
    }
  ],
  "traps": [
    { "id": "wrapper-equality", "section": "primitive-types-and-wrappers" }
  ],
  "drills": [
    {
      "id": "employee-service",
      "code": "public class EmployeeService {\n    ...\n}",
      "findings": [
        { "lines": [11], "trap": "wrapper-equality", "answer": "Why it is wrong and the fix." }
      ],
      "note": "Optional; for a control (no findings), why the code is right."
    }
  ]
}
```

- `version`, `resumo`, `mistake`, and inside `explanation` the `code`, `interviewQuestion`, `interviewAnswer` and `references` fields are optional. A `mistake` always has `code`; an `interviewAnswer` needs an `interviewQuestion`, and the page shows it folded under **How to answer**.
- `id` is the Section id: short kebab-case English, unique within the topic across all levels, and never changed after creation. Traps refer to sections by `id`, so renaming a section or moving it to another level keeps every link. Terms are defined in `CONTEXT.md`.
- `traps` and `drills` are optional. A trap points at the Section id that teaches it (any level of the topic). Drill ids are kebab-case, unique within the topic across levels and never changed: the study record is keyed by them. `lines` are 1-based lines of `code`. A drill with no findings is a control; a drill has at most 6 findings, which is also how many lines a learner may mark in any drill. Each trap must appear in at least 3 drills, so no single example becomes the cue. Drill code must not contain hints such as `// WRONG` or comments next to the bug.
- `category` drives the filters. Allowed values: `conceitos`, `pratica`, `boas-praticas`, `ferramentas`.
- The language of `code` is detected automatically. Code is shown as plain text, so `<tag>` appears literally.
- In `text` and `resumo`, a blank line starts a new paragraph, `` `code` `` renders as inline code and `**bold**` as bold. No HTML is interpreted.
- `npm test` checks every file in `public/data` against these rules (`core/utils/content.validation.ts`), including that each file is registered in `topics.ts`. CI runs the tests before the build, so invalid content is never deployed.

The goal is to keep each JSON focused on one major subject rather than creating a separate file for every small concept.

## 🚀 Deployment (GitHub Pages)

This is an Angular application, so GitHub Pages must serve the **build output** (`dist/estudos-dev/browser`), not the repository files. The workflow `.github/workflows/deploy.yml` does this on every push to `master` (or by hand from the Actions tab): it runs `npm ci`, the tests and `ng build`, then publishes `dist/estudos-dev/browser`.

One-time setup: in **Settings → Pages**, set **Source = GitHub Actions**. With "Deploy from a branch", Pages publishes the raw repository and the site shows only this README.

## 🚧 Roadmap

Possible future improvements include:

- [x] Expand the technical knowledge base
- [x] Add more Java and backend topics
- [x] Improve topic navigation
- [x] Add search functionality
- [x] Add progress tracking
- [x] Add responsive/mobile improvements
- [ ] Improve accessibility
- [x] Add additional practical examples and code snippets
- [ ] Add a GitHub Actions workflow to build and deploy to GitHub Pages
- [ ] Validate the JSON content automatically in the tests

## 🎯 Purpose

This project is primarily a personal study and reference tool.

Its structure also serves as a practical exercise in:

- Frontend development
- Angular and TypeScript
- Data-driven interfaces
- JSON data modeling
- UI organization
- Git and GitHub
- Software development documentation

## 👤 Author

**Marcos Pelizari**

Developer focused on software development, backend technologies, Java, and continuous learning.

---

Built as a living knowledge base — continuously updated as new concepts are learned and practiced.