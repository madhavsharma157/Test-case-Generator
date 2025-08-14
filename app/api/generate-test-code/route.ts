import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { groq } from "@ai-sdk/groq"

interface TestCodeGenerationRequest {
  selectedSuggestions: Array<{
    id: string
    name: string
    description: string
    type: string
    priority: string
    testScenario: string
    filePath: string
    fileName: string
    language: string
  }>
  originalFiles: Array<{
    path: string
    content: string
    language: string
  }>
  githubToken: string
  repoFullName: string
  testingFramework?: string
}

interface GeneratedTestFile {
  fileName: string
  filePath: string
  language: string
  framework: string
  content: string
  suggestions: string[]
  error?: string
}

export async function POST(request: NextRequest) {
  try {
    const {
      selectedSuggestions,
      originalFiles,
      githubToken,
      repoFullName,
      testingFramework,
    }: TestCodeGenerationRequest = await request.json()

    if (!selectedSuggestions || selectedSuggestions.length === 0) {
      return NextResponse.json({ error: "No test suggestions provided" }, { status: 400 })
    }

    // Group suggestions by file
    const suggestionsByFile = selectedSuggestions.reduce(
      (acc, suggestion) => {
        if (!acc[suggestion.filePath]) {
          acc[suggestion.filePath] = []
        }
        acc[suggestion.filePath].push(suggestion)
        return acc
      },
      {} as Record<string, typeof selectedSuggestions>,
    )

    // Fetch original file contents if not provided
    const filesWithContent = await Promise.all(
      Object.keys(suggestionsByFile).map(async (filePath) => {
        const existingFile = originalFiles.find((f) => f.path === filePath)
        if (existingFile) {
          return existingFile
        }

        try {
          const response = await fetch(`https://api.github.com/repos/${repoFullName}/contents/${filePath}`, {
            headers: {
              Authorization: `token ${githubToken}`,
              Accept: "application/vnd.github.v3+json",
            },
          })

          if (!response.ok) {
            throw new Error(`Failed to fetch ${filePath}`)
          }

          const data = await response.json()
          const content = Buffer.from(data.content, "base64").toString("utf-8")
          const fileName = filePath.split("/").pop() || ""
          const language = getLanguageFromExtension(fileName)

          return {
            path: filePath,
            content,
            language,
          }
        } catch (error) {
          console.error(`Error fetching ${filePath}:`, error)
          return {
            path: filePath,
            content: "",
            language: "unknown",
            error: `Failed to fetch file content`,
          }
        }
      }),
    )

    // Generate test code for each file
    const generatedTestFiles = await Promise.all(
      filesWithContent.map(async (file) => {
        const fileSuggestions = suggestionsByFile[file.path] || []

        if (!file.content || fileSuggestions.length === 0) {
          return {
            fileName: `${file.path
              .split("/")
              .pop()
              ?.replace(/\.[^/.]+$/, "")}.test.${getTestExtension(file.language)}`,
            filePath: file.path,
            language: file.language,
            framework: getTestingFramework(file.language, testingFramework),
            content: "",
            suggestions: fileSuggestions.map((s) => s.name),
            error: "No content or suggestions available",
          }
        }

        try {
          const framework = getTestingFramework(file.language, testingFramework)
          const testFileName = generateTestFileName(file.path, file.language)

          const prompt = `Generate comprehensive test code for the following file based on the selected test suggestions.

Original File: ${file.path}
Language: ${file.language}
Testing Framework: ${framework}

Original Code:
\`\`\`${file.language}
${file.content}
\`\`\`

Selected Test Suggestions:
${fileSuggestions
  .map(
    (s, i) => `
${i + 1}. ${s.name}
   Description: ${s.description}
   Type: ${s.type}
   Priority: ${s.priority}
   Scenario: ${s.testScenario}
`,
  )
  .join("\n")}

Please generate a complete test file that:
1. Uses the ${framework} testing framework
2. Imports the necessary modules and the code being tested
3. Implements all the selected test suggestions as actual test cases
4. Follows best practices for ${file.language} testing
5. Includes proper setup, teardown, and mocking if needed
6. Uses descriptive test names and clear assertions
7. Handles edge cases and error scenarios as suggested

Generate ONLY the test code, no explanations. The code should be ready to run.`

          const { text } = await generateText({
            model: groq("llama-3.1-70b-versatile"),
            prompt,
            maxTokens: 3000,
          })

          return {
            fileName: testFileName,
            filePath: file.path,
            language: file.language,
            framework,
            content: text.trim(),
            suggestions: fileSuggestions.map((s) => s.name),
          }
        } catch (error) {
          console.error(`Error generating test code for ${file.path}:`, error)
          return {
            fileName: generateTestFileName(file.path, file.language),
            filePath: file.path,
            language: file.language,
            framework: getTestingFramework(file.language, testingFramework),
            content: "",
            suggestions: fileSuggestions.map((s) => s.name),
            error: "Failed to generate test code",
          }
        }
      }),
    )

    return NextResponse.json({
      success: true,
      testFiles: generatedTestFiles,
      totalFiles: generatedTestFiles.length,
      totalSuggestions: selectedSuggestions.length,
    })
  } catch (error) {
    console.error("Error in test code generation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

function getLanguageFromExtension(fileName: string): string {
  const ext = fileName.toLowerCase().split(".").pop() || ""
  const langMap: Record<string, string> = {
    js: "javascript",
    ts: "typescript",
    jsx: "javascript",
    tsx: "typescript",
    py: "python",
    java: "java",
    cpp: "cpp",
    c: "c",
    cs: "csharp",
    php: "php",
    rb: "ruby",
    go: "go",
    rs: "rust",
    swift: "swift",
  }
  return langMap[ext] || "unknown"
}

function getTestExtension(language: string): string {
  const extMap: Record<string, string> = {
    javascript: "js",
    typescript: "ts",
    python: "py",
    java: "java",
    cpp: "cpp",
    c: "c",
    csharp: "cs",
    php: "php",
    ruby: "rb",
    go: "go",
    rust: "rs",
    swift: "swift",
  }
  return extMap[language] || "txt"
}

function getTestingFramework(language: string, preferred?: string): string {
  if (preferred) return preferred

  const frameworkMap: Record<string, string> = {
    javascript: "Jest",
    typescript: "Jest",
    python: "pytest",
    java: "JUnit",
    cpp: "Google Test",
    c: "Unity",
    csharp: "NUnit",
    php: "PHPUnit",
    ruby: "RSpec",
    go: "testing",
    rust: "built-in test",
    swift: "XCTest",
  }
  return frameworkMap[language] || "Generic"
}

function generateTestFileName(originalPath: string, language: string): string {
  const pathParts = originalPath.split("/")
  const fileName = pathParts.pop() || ""
  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, "")
  const testExt = getTestExtension(language)

  // Different naming conventions for different languages
  if (language === "python") {
    return `test_${nameWithoutExt}.${testExt}`
  } else if (language === "java") {
    return `${nameWithoutExt}Test.${testExt}`
  } else {
    return `${nameWithoutExt}.test.${testExt}`
  }
}
