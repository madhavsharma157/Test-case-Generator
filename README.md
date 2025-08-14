# 🧪 Test Case Generator

A **Next.js + TypeScript** application that automatically generates test cases, corresponding test code, and even creates GitHub Pull Requests for your repositories.  
It’s designed for developers who want to speed up test creation, improve coverage, and integrate automation into their workflow.

---

## 🚀 Features

- **AI-Driven Test Generation** – Generate test cases from given prompts or specifications.
- **Code Generation** – Produce unit/integration test code from generated cases.
- **Pull Request Automation** – Automatically push generated tests to a GitHub repo.
- **Modern UI** – Built with Next.js App Router, Tailwind CSS, and reusable UI components.
- **Extensible API** – Backend endpoints that can be reused in other projects.

---

## 📂 Project Structure

.
├── app/
│ ├── api/
│ │ ├── generate-tests/route.ts # Generates structured test cases
│ │ ├── generate-test-code/route.ts # Generates actual test code
│ │ └── create-pr/route.ts # Creates a PR in GitHub repo
│ ├── globals.css # Global styles
│ ├── layout.tsx # Layout wrapper
│ ├── loading.tsx # Loading spinner
│ └── page.tsx # Home page UI
├── components/ # UI components
│ ├── theme-provider.tsx
│ └── ui/ # Reusable ShadCN UI elements
├── package.json
├── tsconfig.json
├── next.config.mjs
└── pnpm-lock.yaml

yaml
Copy
Edit

---

## 🛠️ Tech Stack

| Layer          | Technology |
|----------------|------------|
| Frontend       | Next.js (App Router), React, TypeScript |
| Styling        | Tailwind CSS, PostCSS |
| UI Components  | ShadCN UI |
| Backend/API    | Next.js API Routes |
| AI Integration | OpenAI API |
| Deployment     | Vercel / Node.js |
| Package Manager| pnpm |

---

## 📦 Installation

```bash
# Clone repository
git clone https://github.com/yourusername/test-case-generator.git
cd test-case-generator

# Install dependencies
pnpm install

# Start dev server
pnpm dev
Visit: http://localhost:3000

⚙️ Environment Variables
Create .env.local:

env
Copy
Edit
OPENAI_API_KEY=your_openai_api_key
GITHUB_TOKEN=your_github_personal_access_token
GITHUB_REPO=your_github_repo_name
GITHUB_OWNER=your_github_username
📌 API Documentation
1️⃣ POST /api/generate-tests
Description: Generates structured test cases based on user input.

Request:

json
Copy
Edit
{
  "description": "Login functionality for e-commerce site",
  "testType": "unit"
}
Response:

json
Copy
Edit
{
  "tests": [
    {
      "title": "Valid credentials should log in successfully",
      "input": { "username": "user", "password": "pass" },
      "expectedOutput": "Redirect to dashboard"
    }
  ]
}
2️⃣ POST /api/generate-test-code
Description: Generates test code from the structured test cases.

Request:

json
Copy
Edit
{
  "tests": [
    {
      "title": "Valid credentials should log in successfully",
      "input": { "username": "user", "password": "pass" },
      "expectedOutput": "Redirect to dashboard"
    }
  ],
  "framework": "jest"
}
Response:

json
Copy
Edit
{
  "code": "test('Valid credentials...', () => {...})"
}
3️⃣ POST /api/create-pr
Description: Creates a GitHub Pull Request with the generated tests.

Request:

json
Copy
Edit
{
  "branchName": "feature/add-login-tests",
  "commitMessage": "Add login tests",
  "files": [
    {
      "path": "tests/login.test.js",
      "content": "test('Valid credentials...', () => {...})"
    }
  ]
}
Response:

json
Copy
Edit
{
  "url": "https://github.com/username/repo/pull/123"
}
▶️ Scripts
bash
Copy
Edit
pnpm dev       # Development
pnpm build     # Production build
pnpm start     # Start production server
pnpm lint      # Run ESLint
🤝 Contributing
Fork repo

Create feature branch

Commit changes

Push branch

Create Pull Request

📄 License
MIT License – see LICENSE

👨‍💻 Author
Madhav Sharma
📧 madhav.sharma@email.com


