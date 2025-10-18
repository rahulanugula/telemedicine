const chatBody = document.getElementById("chat-body");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");

// Predefined responses for the chatbot
const responses = {
  hello: "Hi there! How can I help you today?",
  "how are you": "I'm just a chatbot, but I'm functioning perfectly! 😊",
  help: "Sure! Tell me what you need help with.",
  "what is your name": "I'm your friendly MedConnect assistant. What's your name?",
  default: "I'm sorry, I didn't quite understand that. Can you rephrase?",
};

// Event listener for the send button
sendBtn.addEventListener("click", () => {
  const userMessage = userInput.value.trim().toLowerCase(); // Normalize input
  if (userMessage) {
    displayMessage(userMessage, "user-message");
    setTimeout(() => {
      const botReply = getBotResponse(userMessage);
      displayMessage(botReply, "bot-message");
    }, 500);
    userInput.value = ""; // Clear input field
  }
});

// Display message in the chat body
function displayMessage(text, className) {
  const message = document.createElement("div");
  message.className = className;
  message.textContent = text;
  chatBody.appendChild(message);
  chatBody.scrollTop = chatBody.scrollHeight; // Auto-scroll to the latest message
}

// Get the chatbot's response
function getBotResponse(input) {
  return responses[input] || responses.default;
}
