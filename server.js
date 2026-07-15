// 1. Import our dependencies
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse'); // Our new PDF text extraction tool
require('dotenv').config();

// 2. Initialize the Express application
const app = express();
const PORT = process.env.PORT || 5000;

// 3. Setup Middlewares
app.use(cors());
app.use(express.json());

// 4. Configure Multer to hold files in RAM (memory storage) instead of saving them to disk
const upload = multer({ storage: multer.memoryStorage() });

// Basic test route
app.get('/api/health', (req, res) => {
    res.json({ status: "Server is running perfectly!" });
});

// 5. The Upload & Extract Pipeline Route
// We pass `upload.single('file')` to tell multer to intercept one file named 'file'
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        // Safety check: Did they actually send a file?
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded. Please select a PDF file." });
        }

        console.log(`📥 Received file: ${req.file.originalname}`);

        // The raw PDF file buffer is living inside req.file.buffer
        const dataBuffer = req.file.buffer;

        // Use pdf-parse to extract the text
        const parsedData = await pdfParse(dataBuffer);

        // Send back a success response with some basic document statistics and the raw text
        res.json({
            message: "File successfully parsed!",
            fileName: req.file.originalname,
            totalPages: parsedData.numpages,
            textSample: parsedData.text.slice(0, 500) + "...", // Sending just the first 500 characters so we don't crash the browser
            rawText: parsedData.text // The full string we will pass to the AI model later
        });

    } catch (error) {
        console.error("❌ Error parsing PDF:", error);
        res.status(500).json({ error: "Failed to extract text from the PDF file." });
    }
});

// 6. Start the server
app.listen(PORT, () => {
    console.log(`🚀 Server is listening down the pipe on port ${PORT}`);
});