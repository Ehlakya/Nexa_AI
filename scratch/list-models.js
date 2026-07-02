import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";

// Read API key from .env file
const envContent = fs.readFileSync(".env", "utf8");
const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
const apiKey = match ? match[1].trim() : "";

async function run() {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    const data = await response.json();
    if (data.models) {
      console.log("Model Names:");
      data.models.forEach(m => console.log(`- ${m.name}`));
    } else {
      console.log("Response:", data);
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

run();
