import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { groq } from "@ai-sdk/groq"

interface TestGenerationRequest {
  files: Array<{
    path: string
    content: string
    language: string
  }>
  githubToken: string
  repoFullName: string
}

export async function POST(request: NextRequest) {
  try {
    const { files, githubToken, repoFullName }: TestGenerationRequest = await request.json()

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    // Fetch file contents from GitHub
    const filesWithContent = await Promise.all(
      files.map(async (file) => {
        try {
          const response = await fetch(`https://api.github.com/repos/${repoFullName}/contents/${file.path}`, {
            headers: {
              Authorization: `token ${githubToken}`,
              Accept: "application/vnd.github.v3+json",
            },
          })

          if (!response.ok) {
            throw new Error(`Failed to fetch ${file.path}`)
          }

          const data = await response.json()
          const content = Buffer.from(data.content, "base64").toString("utf-8")

          return {
            ...file,
            content,
            size: content.length,
          }
        } catch (error) {
          console.error(`Error fetching ${file.path}:`, error)
          return {
            ...file,
            content: "",
            error: `Failed to fetch file content`,
          }
        }
      }),
    )

    // Generate test suggestions for each file
    const testSuggestions = await Promise.all(
      filesWithContent.map(async (file) => {
        if (!file.content || file.error) {
          return {
            filePath: file.path,
            error: file.error || "No content available",
            suggestions: [],
          }
        }

        try {
          const prompt = `Analyze the following ${file.language} code and generate comprehensive test case suggestions. 

File: ${file.path}
Code:
\`\`\`${file.language}
${file.content}
\`\`\`

Please provide:
1. A brief analysis of the code's functionality
2. 5-8 specific test case suggestions with:
   - Test name/description
   - What it should test
   - Expected behavior
   - Test type (unit, integration, edge case, etc.)

Focus on:
- Core functionality testing
- Edge cases and error handling
- Input validation
- Return value verification
- State changes (if applicable)

Format your response as JSON with this structure:
{
  "analysis": "Brief description of what this code does",
  "suggestions": [
    {
      "name": "Test case name",
      "description": "What this test should verify",
      "type": "unit|integration|edge-case|error-handling",
      "priority": "high|medium|low",
      "testScenario": "Detailed scenario description"
    }
  ]
}`

          const { text } = await generateText({
            model: groq("llama-3.1-70b-versatile"),
            prompt,
            maxTokens: 2000,
          })

          // Try to parse the JSON response
          let parsedResponse
          try {
            // Extract JSON from the response if it's wrapped in markdown
            const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/)
            const jsonString = jsonMatch ? jsonMatch[1] || jsonMatch[0] : text
            parsedResponse = JSON.parse(jsonString)
          } catch (parseError) {
            // If JSON parsing fails, create a structured response from the text
            parsedResponse = {
              analysis: "AI analysis completed",
              suggestions: [
                {
                  name: "Generated Test Suggestions",
                  description: text.substring(0, 200) + "...",
                  type: "general",
                  priority: "medium",
                  testScenario: text,
                },
              ],
            }
          }

          return {
            filePath: file.path,
            fileName: file.path.split("/").pop(),
            language: file.language,
            analysis: parsedResponse.analysis,
            suggestions: parsedResponse.suggestions || [],
            codePreview: file.content.substring(0, 300) + (file.content.length > 300 ? "..." : ""),
          }
        } catch (error) {
          console.error(`Error generating tests for ${file.path}:`, error)
          return {
            filePath: file.path,
            fileName: file.path.split("/").pop(),
            error: "Failed to generate test suggestions",
            suggestions: [],
          }
        }
      }),
    )

    return NextResponse.json({
      success: true,
      results: testSuggestions,
      totalFiles: files.length,
      processedFiles: testSuggestions.filter((r) => !r.error).length,
    })
  } catch (error) {
    console.error("Error in test generation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
