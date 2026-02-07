import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

// IMPORTANT: In a real Expo app, you would use a library like 'expo-constants' to get environment variables.
// For example: `process.env.EXPO_PUBLIC_API_KEY`.
// For now, it checks a placeholder `process.env`. You must configure this.
if (process.env.API_KEY) {
    try {
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    } catch(e) {
        console.error("Failed to initialize GoogleGenAI. Check if the API key is valid.", e);
    }
} else {
    console.warn("Gemini API key is not configured in process.env.API_KEY. The FAQ feature will be disabled.");
}


export const askGeminiFaq = async (question: string): Promise<string> => {
    if (!ai) {
        // Simulate a helpful AI response if the service isn't configured.
        console.warn("Gemini service not configured. Returning a canned response.");
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
        const lowerCaseQuestion = question.toLowerCase();

        if (lowerCaseQuestion.includes('add') && (lowerCaseQuestion.includes('device') || lowerCaseQuestion.includes('light'))) {
            return "To add a device, go to the 'Add Device' tab. You can either scan for nearby Wi-Fi modules or connect manually by entering the device's SSID and password.";
        }
        if (lowerCaseQuestion.includes('voltage') || lowerCaseQuestion.includes('graph') || lowerCaseQuestion.includes('chart')) {
            return "You can view voltage graphs on the 'Graphs' tab. It provides daily, weekly, and monthly views of your home's voltage stability.";
        }
        if (lowerCaseQuestion.includes('room') || lowerCaseQuestion.includes('home')) {
            return "You can manage your homes and rooms from the 'Home' tab. Select a home to view its rooms, and from there you can add or remove rooms as needed.";
        }
        return "The AI service is not configured, so I can't give a live answer right now. However, you can ask me about adding devices, viewing voltage graphs, or managing rooms!";
    }

    console.log(`Sending question to Gemini API: "${question}"`);
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: question,
            config: {
                systemInstruction: "You are a friendly and concise assistant for the 'Aura Home' smart home app. Your knowledge is strictly limited to the app's features: adding a device (via Wi-Fi scan or manual SSID entry), monitoring voltage graphs (daily, weekly, monthly views), and managing homes and rooms (adding/removing). If a user asks about anything else, politely state that you can only help with questions related to the Aura Home app.",
            },
        });
        return response.text;
    } catch (error) {
        console.error("Gemini API call failed:", error);
        return "Sorry, I'm having trouble connecting to my brain right now. Please try again in a moment.";
    }
};