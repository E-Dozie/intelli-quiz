# IntelliQuiz AI - The Smartest Way to Ace JAMB 🚀

IntelliQuiz AI is a next-generation study platform designed specifically for Nigerian students preparing for the **Joint Admissions and Matriculation Board (JAMB)** exams. Powered by **Google Gemini 2.0 Flash**, it transforms passive studying into an active, AI-guided learning experience.

---

## ✨ Key Features

### 🤖 AI-Powered Learning (Gemini 2.0 Flash)
- **Concept Explainer:** Stuck on a difficult question? Get a textbook-style explanation of the underlying concepts.
- **Dynamic Analogy Generator:** Simplifies complex theories with relatable, real-world analogies.
- **Smart Hints:** Get gentle nudges and insights that help you solve problems without giving away the answer.
- **Similar Question Generator:** If you miss a question, the AI generates similar ones to help you master the concept.
- **Personalized Performance Analysis:** Receives actionable advice based on your quiz results, identifying your strengths and areas for improvement.

### 📚 Comprehensive Study Tools
- **Automated Study Guides:** Instantly generate structured study guides for any JAMB topic, complete with LaTeX-rendered formulas and examples.
- **LaTeX Support:** Beautifully rendered mathematical and scientific equations using **KaTeX**.
- **Note-Taking:** Save your thoughts and key takeaways directly within the app.
- **Starred Questions:** Save tricky questions for future review and mastery.
- **Multiple Question Types:** Support for standard multiple-choice, image-based, and passage-based questions.

### 📊 Progress Tracking
- **Visual Analytics:** Interactive dashboards (powered by **Recharts**) to track your scores over time.
- **History:** Access your previous quiz sessions and study guides anytime.

---

## 🛠️ Tech Stack

- **Frontend:** React 19 (TypeScript), Vite, Tailwind CSS, Framer Motion.
- **AI Engine:** Google Generative AI (Gemini API).
- **Backend:** Firebase (Authentication, Firestore, Analytics).
- **Formatting:** React Markdown, KaTeX (for math).

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- A Google AI Studio API Key (for Gemini)
- A Firebase Project

### Installation

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/your-username/intelliquiz-ai.git
    cd intelliquiz-ai
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Environment Setup:**
    Create a `.env.local` file in the root directory and add your keys:
    ```env
    VITE_GEMINI_API_KEY=your_gemini_api_key
    VITE_FIREBASE_API_KEY=your_firebase_key
    VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
    VITE_FIREBASE_PROJECT_ID=your_project_id
    VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
    VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
    VITE_FIREBASE_APP_ID=your_app_id
    VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
    ```

4.  **Run Development Server:**
    ```bash
    npm run dev
    ```

---

## 🔒 Security & Privacy

This repository is configured to **not** include the `scripts/` directory or sensitive service account keys. All API interactions are handled via environment variables.

---

## 🎓 About JAMB
This application is specifically tuned to the Nigerian educational curriculum, supporting subjects like:
- Medicine & Surgery
- Engineering
- Law
- Business Administration
- Computer Science
...and many more.
