import { QuizQuestion, Difficulty, DiveDeeperQuestion, SimilarQuestion, ImageQuizQuestion, PassageQuizQuestion, StandardQuizQuestion } from '../types';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  throw new Error("VITE_GEMINI_API_KEY environment variable not set");
}

const BASE_URL = '/api/v1beta/models/gemini-2.0-flash:generateContent';

const handleFetchErrors = async (response: Response) => {
  if (!response.ok) {
    try {
      const errorBody = await response.json();
      const errorMessage = errorBody.error?.message || `HTTP error! status: ${response.status}`;
      throw new Error(errorMessage);
    } catch {
      // If parsing the error body fails, throw a generic error
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  }
  return response.json();
};

// Helper to construct the context string
const buildContext = (question: DiveDeeperQuestion) => {
  let context = ``;
  if (question.subject) context += `Subject: ${question.subject}\n`;
  if (question.topic) context += `Topic: ${question.topic}\n`;
  if (question.instruction) context += `Instruction: ${question.instruction}\n`;
  if (question.passage) context += `Passage: "${question.passage}"\n`;
  context += `Question: "${question.question}"`;
  return context;
};


const sanitizeQuestion = (q: Partial<QuizQuestion>): QuizQuestion => {
  const baseQuestion = {
    id: crypto.randomUUID(),
    question: q.question || '',
    options: q.options || [],
    correctAnswer: q.correctAnswer || '',
    explanation: q.explanation || 'No explanation provided.',
    learningSources: q.learningSources || [],
    topic: q.topic || '',
    instruction: q.instruction || null,
    isStarred: q.isStarred || false,
  };

  const questionType = q.questionType || 'standard';

  if (questionType === 'image') {
    return {
      ...baseQuestion,
      questionType: 'image',
      imageUrl: (q as ImageQuizQuestion).imageUrl || '', // imageUrl is required for ImageQuizQuestion
    } as ImageQuizQuestion;
  } else if (questionType === 'passage') {
    return {
      ...baseQuestion,
      questionType: 'passage',
      passage: (q as PassageQuizQuestion).passage || '', // passage is required for PassageQuizQuestion
    } as PassageQuizQuestion;
  } else {
    return {
      ...baseQuestion,
      questionType: 'standard',
    } as StandardQuizQuestion;
  }
};

export const generateQuiz = async (topic: string, difficulty: Difficulty, numQuestions: number): Promise<QuizQuestion[]> => {
  const prompt = `
    Generate a ${numQuestions}-question multiple-choice quiz about "${topic}" with a difficulty level of "${difficulty}".
    For each question, you must provide a JSON object with the following exact structure:
    {
      "question": "Your question here",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "The correct option text",
      "explanation": "A detailed explanation of why the answer is correct.",
      "learningSources": ["http://example.com/source1", "http://example.com/source2"]
    }
    Ensure the options are distinct and plausible. Provide exactly 4 options for each question.
    Use latex to better display mathematical and scientific formuala, equations, expression
    use new line to space out explanations
    The final output should be a JSON object with a single key "questions" which is an array of these question objects.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    const data = await handleFetchErrors(response);
    const rawText = data.candidates[0].content.parts[0].text;

    try {
      const startIndex = rawText.indexOf('{');
      const endIndex = rawText.lastIndexOf('}');
      if (startIndex === -1 || endIndex === -1) {
        throw new Error("No JSON object found in the response.");
      }
      const jsonString = rawText.substring(startIndex, endIndex + 1);
      const parsedResponse = JSON.parse(jsonString);

      if (parsedResponse && parsedResponse.questions) {
        const sanitizedQuestions = parsedResponse.questions.map(sanitizeQuestion);
        return sanitizedQuestions;
      } else {
        throw new Error("Invalid response format from AI: 'questions' array not found.");
      }
    } catch (parseError) {
      console.error("Failed to parse JSON response from AI.", { error: parseError, rawResponse: rawText });
      throw new Error("Failed to parse quiz data from AI service.");
    }
  } catch (error) {
    console.error("Error generating quiz:", error);
    throw new Error(`Failed to generate quiz from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const analyzeAnswer = async (question: DiveDeeperQuestion): Promise<string> => {
  const context = buildContext(question);
  const prompt = `
    Analyze the following JAMB curriculum question and the user's answer.

    Context:
    ${context}

    User's Answer: "${question.selectedAnswer}"
    Correct Answer: "${question.correctAnswer}"

    Adopt the formal, objective tone of a textbook. Do not address the user directly. Analyze the user's answer, explaining the potential misunderstanding that led to it. Then, explain the correct answer in detail. Use LaTeX for mathematical expressions by enclosing them in single dollar signs (e.g., $x^2 + y^2 = z^2$). Use markdown for formatting, with single asterisks for italics and double asterisks for bold.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error getting AI explanation:", error);
    throw new Error(`Failed to get explanation from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const getConceptExplanation = async (question: DiveDeeperQuestion): Promise<string> => {
  const context = buildContext(question);
  const prompt = `
    You are a textbook author. Your task is to explain the key concepts required to answer a question from the Nigerian JAMB curriculum.

    **DO NOT:**
    - Address the user.
    - Talk about the process of learning, vocabulary, or answering questions.
    - Write an introduction or conclusion.

    **DO:**
    - Directly identify the core concepts, terms, or principles tested in the question.
    - For each concept, provide a clear, concise, textbook-style explanation.
    - If scientific or mathematical, include relevant formulas or definitions.
    - If historical or literary, provide necessary context or character summaries.
    - Structure your response as a list of concepts and their explanations.

    **Question Context:**
    ${context}

    Begin the explanation directly.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error getting concept explanation:", error);
    throw new Error(`Failed to get concept explanation from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const generateSimilarQuestion = async (question: DiveDeeperQuestion): Promise<SimilarQuestion> => {
  const context = buildContext(question);
  const prompt = `
    Based on the following JAMB curriculum question, generate a new, unique multiple-choice question that tests the same core concept.

    Original Question Context:
    ${context}

    Provide the new question, 4 distinct options, and the correct answer in a JSON format: { "question": "...", "options": [...], "correctAnswer": "..." }. The new question must be different from the original.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    const data = await handleFetchErrors(response);
    const rawText = data.candidates[0].content.parts[0].text;
    const startIndex = rawText.indexOf('{');
    const endIndex = rawText.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("No JSON object found in the response.");
    }
    const jsonString = rawText.substring(startIndex, endIndex + 1);
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Error generating similar question:", error);
    throw new Error(`Failed to generate similar question from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const simplifyQuestion = async (question: DiveDeeperQuestion): Promise<string> => {
  const context = buildContext(question);
  const prompt = `
    Rephrase the following JAMB curriculum question in simpler terms, while retaining the core academic concept being tested. Present the result as a textbook would, without addressing a user.

    Original Question Context:
    ${context}

    Use LaTeX for mathematical expressions by enclosing them in single dollar signs (e.g., $x^2 + y^2 = z^2$). Use markdown for formatting, with single asterisks for italics and double asterisks for bold.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error simplifying question:", error);
    throw new Error(`Failed to simplify question from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const getAnalogy = async (question: DiveDeeperQuestion): Promise<string> => {
  const context = buildContext(question);
  const prompt = `
    Provide a real-world analogy to help understand the main concept in the following JAMB curriculum question. The analogy should be clear, concise, and directly related to the core principle.

    Question Context:
    ${context}

    Present the analogy as a textbook would, without addressing a user. Use markdown for formatting, with single asterisks for italics and double asterisks for bold.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error getting analogy:", error);
    throw new Error(`Failed to get analogy from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const generateFiveSimilarQuestions = async (question: DiveDeeperQuestion): Promise<SimilarQuestion[]> => {
  const context = buildContext(question);
  const prompt = `
    Based on the following JAMB curriculum question, generate 5 new, unique multiple-choice questions that test the same core concept.

    Original Question Context:
    ${context}

    Provide the new questions in a JSON format with a single key "questions" which is an array of objects, where each object has this structure: { "question": "...", "options": ["...", "...", "...", "..."], "correctAnswer": "..." }.
    The new questions must be different from the original. Ensure there are exactly 4 options for each question.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    const data = await handleFetchErrors(response);
    const rawText = data.candidates[0].content.parts[0].text;
    const startIndex = rawText.indexOf('{');
    const endIndex = rawText.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("No JSON object found in the response.");
    }
    const jsonString = rawText.substring(startIndex, endIndex + 1);
    const parsedJson = JSON.parse(jsonString);
    if (parsedJson && parsedJson.questions && Array.isArray(parsedJson.questions)) {
      return parsedJson.questions;
    }
    throw new Error("Invalid JSON format from AI. Expected a 'questions' array.");
  } catch (error) {
    console.error("Error generating five similar questions:", error);
    throw new Error(`Failed to generate similar questions from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};


export const getQuestionInsight = async (question: QuizQuestion): Promise<string> => {
  const prompt = `
    You are a master tutor. Your goal is to provide a concise and insightful "Insight" that helps a student understand the core concepts behind a JAMB question and guides them toward the correct answer without giving it away.

    **Your response must start directly with the first section header. Do not include any conversational intro, preamble, or any text before the first header.**

    **Source Information:**
    - Subject: ${question.topic?.split(':')[0] || 'General'}
    - Topic: ${question.topic || 'General'}
    - Question: "${question.question}"
    - Options: ${question.options.join(', ')}
    - Correct Answer: "${question.correctAnswer}"
    - Explanation: "${question.explanation}"

    **Your Task:**

    Craft an "Insight" that is beautifully formatted and helpful for any JAMB subject. The insight should have the following structure:

    **1. Formulas, Constants, and Tables:**
        *   **Only include this section if the question requires a formula, constant, or table.**
        *   If applicable, present the formula clearly using LaTeX.
        *   If there are any relevant physical constants, list them with their values.
        *   If the question provides a table of data, reproduce it using markdown table format.

    **2. Core Concepts:**
        *   Explain the fundamental principle or concept tested in the question in a clear and concise way.

    **3. Working with the Information:**
        *   Explain how the the core concepts previously explained apply to the specific information given in the question.
        *   Avoid repetitive phrasing like "Think about...". Instead, use a variety of sentence structures to guide the user's thinking.

    **4. Hint:**
        *   Provide a subtle hint that helps the user connect the dots and arrive at the answer themselves.

    **Formatting:**
    *   Use bold for all section headers (e.g., **Core Concepts:**).
    *   Do not use \`\\###\` or any other markdown for headers.
    *   Use markdown for formatting (bold for key terms, italics for emphasis, LaTeX for formulas, and markdown tables for data).

    **What to Avoid:**
    *   Do not directly state the answer.
    *   Do not use the exact wording of the explanation.

    Your response should be a concise, engaging, and beautifully formatted piece of text that empowers the student to solve the problem themselves.
  `;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error getting question insight:", error);
    throw new Error(`Failed to get insight from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};

export const generatePerformanceAnalysis = async (subject: string, topicData: { topic: string; score: number; questionsAnswered: number }[]): Promise<string> => {
  const prompt = `As an expert tutor, analyze my performance in ${subject} based on the following data. Provide actionable advice and identify my key strengths and weaknesses. Keep the analysis concise and encouraging.

My performance:
${topicData.map(t => `- ${t.topic}: ${t.score}% (${t.questionsAnswered} questions)`).join('\n')}

Provide a summary starting with "### Overall Performance", then a list of strengths under "**Strengths**", and weaknesses under "**Areas for Improvement**".`;

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error generating performance analysis:", error);
    throw new Error("Failed to get AI analysis.");
  }
};

export const generateStudyGuide = async (topic: string, sampleQuestions?: QuizQuestion[]): Promise<string> => {
  let prompt = `
    Generate a thorough, well-structured study guide on the topic of "${topic}" for the Nigerian JAMB curriculum.
    The study guide should be easy to understand and suitable for someone preparing for their JAMB exams.

    Include the following sections:
    - Key Concepts: Clear definitions of the most important terms. Explained with examples (2)
    - Core Principles: Simple explanations of the main ideas. Explained with examples (2). Provide insight full analogies ("think of it as...") where things get complicated
    - Advanced Applications: this is where you address the various ways this concepts are manoevered and applied in reality based on the questions given below. Provide insight full analogies ("think of it as...") where things get complicated
    - Formulas: Important formulas rendered in LaTeX (e.g., $E=mc^2$).
    - Examples: Practical examples or analogies touching all necessary and then tricky areas, to aid understanding.
    - Scientific, mathematical representation, equations should be rendered in LaTex
    - Use markdown for formatting.
    - Ensure that long equations are writen on their own new line
    - Ensure there are always double new lines between headers and their content, and between different sections, for improved readability.
  `;

  if (sampleQuestions && sampleQuestions.length > 0) {
    const questionsText = sampleQuestions.map((q, i) => `Question ${i + 1}: ${q.question}`).join('\n');
    prompt += `
      \nTo ensure the study guide is highly relevant, focus on the concepts and knowledge required to answer the following sample questions from the topic:\n${questionsText}
      \nTailor the content to cover the specific areas these questions address, in addition to the fundamental principles of the topic.
    `;
  }

  try {
    const response = await fetch(`${BASE_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await handleFetchErrors(response);
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error("Error generating study guide:", error);
    throw new Error(`Failed to generate study guide from AI service. ${error instanceof Error ? error.message : ''}`.trim());
  }
};