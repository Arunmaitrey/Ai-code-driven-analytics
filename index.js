import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

app.get('/', (req, res) => {
  res.send('Edge Test Case Generator is running...');
});

app.get('/healthy', (req, res) => {
  res.status(200).send('Server is healthy ✅');
});

app.post('/generate-testcases', async (req, res) => {
  try {
    const { question, answer, testCases } = req.body;

    const formattedTestCases = testCases
      .map(tc => `Input:\n${tc.input}\nExpected Output:\n${tc.output}`)
      .join('\n\n');

    const prompt = `
You are an expert software engineer and test case generator.

Given the coding problem below, its correct solution, and a few test cases, generate 20 additional **edge test cases** that thoroughly test the problem's logic, boundary conditions, and performance.

Each test case must be returned as a **JSON object** with the following fields:
- "input": string (input data to the function)
- "point": number (difficulty score from 1 to 100)
- "output": string (expected output)
- "avgTime": number (estimated average time in ms)
- "maxTime": number (estimated maximum time in ms)
- "minTime": number (estimated minimum time in ms)
- "isSample": boolean (false for edge test cases)
- "avgMemory": number (estimated average memory in KB)
- "maxMemory": number (estimated maximum memory in KB)
- "minMemory": number (estimated minimum memory in KB)
- "note": string (optional explanation for the test case, like "stress test", "corner case", etc.)

### Problem:
${question}

### Solution:
${answer}

### Sample Test Cases:
${formattedTestCases}

### Edge Test Cases (in JSON format):
[
  {
    "input": "1 1 1 1",
    "point": 10,
    "output": "1 1 1 1",
    "avgTime": 5,
    "maxTime": 10,
    "minTime": 0,
    "isSample": false,
    "avgMemory": 500,
    "maxMemory": 1000,
    "minMemory": 0,
    "note": "example corner case"
  }
]
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = await response.text();

    // Extract JSON from ```json ... ``` or fallback to raw
    const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    const jsonString = match ? match[1] : text;

    try {
      const parsed = JSON.parse(jsonString);
      res.json({ edgeTestCases: parsed });  // ✅ DO NOT change key as per your request
    } catch (parseErr) {
      console.warn("⚠️ Gemini did not return valid JSON. Returning raw text.");
      res.json({ edgeTestCases: [], rawText: jsonString });
    }
  } catch (error) {
    console.error('❌ Error generating test cases:', error.message);
    res.status(500).json({ error: 'Failed to generate test cases from Gemini' });
  }
});

app.get("/test", async (req, res) => {
  try {
    const problem = `
Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.
    `;
    const solution = `
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
}
    `;
    const testCases = [
      { input: [2, 7, 11, 15], target: 9, output: [0, 1] },
      { input: [3, 2, 4], target: 6, output: [1, 2] }
    ];

    const prompt = `
Generate 10 edge test cases with performance metrics for the following problem:

Problem:
${problem}

Solution:
${solution}

Existing Test Cases:
${JSON.stringify(testCases, null, 2)}
    `;

    const result = await model.generateContent([prompt]);
    const generatedText = await result.response.text();

    console.log("\n🔧 Generated Test Cases:\n");
    console.log(generatedText);

    res.status(200).json({ message: "Test cases generated and logged to console." });

  } catch (error) {
    console.error("❌ Gemini API error:", error.message);
    res.status(500).json({ error: "Gemini API error" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
