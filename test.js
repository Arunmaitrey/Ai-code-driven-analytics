require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = 5050;

app.use(cors());
app.use(bodyParser.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.get("/healthy", (req, res) => {
  res.send("Server is healthy");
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

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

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
    const response = await result.response.text();

    console.log("\n🔧 Generated Test Cases:\n");
    console.log(response);

    res.status(200).json({ message: "Test cases generated and logged to console." });

  } catch (error) {
    console.error("❌ Gemini API error:", error.message);
    res.status(500).json({ error: "Gemini API error" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
