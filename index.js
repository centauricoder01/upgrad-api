const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Configuration
const UPGRAD_API_CONFIG = {
  baseURL: "https://staging-lead-ms.upgrad.dev/apis/lead-drop/vendor/",
  vendor: "vendor1",
  auth: {
    username: "vendor1",
    password: "password1",
  },
};

// Generate Basic Auth header
const getBasicAuthHeader = () => {
  const credentials = `${UPGRAD_API_CONFIG.auth.username}:${UPGRAD_API_CONFIG.auth.password}`;
  return "Basic " + Buffer.from(credentials).toString("base64");
};

app.get("/", async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Yes, beta. I am working.",
  });
});

// API endpoint to submit lead
app.post("/api/submit-lead", async (req, res) => {
  try {
    const { leadData } = req.body;

    // Validate required fields
    if (
      !leadData.firstname ||
      !leadData.lastname ||
      !leadData.phone ||
      !leadData.course
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: firstname, lastname, phone, or course",
      });
    }

    // Clean up the lead data (remove undefined values)
    const cleanedLeadData = JSON.parse(JSON.stringify(leadData));

    // Build the upGrad API URL
    const upgradApiUrl = `${UPGRAD_API_CONFIG.baseURL}${UPGRAD_API_CONFIG.vendor}/`;

    // Prepare headers
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: getBasicAuthHeader(),
      utm_source: "AFFILIATES",
      utm_medium: "1000",
      utm_campaign: "IND_ACQ",
    };

    console.log("Sending request to upGrad API...");

    // Make request to upGrad API
    const response = await axios.post(upgradApiUrl, cleanedLeadData, {
      headers: headers,
      timeout: 30000, // 30 seconds timeout
    });

    const SheetData = {
      firstname: leadData.firstname,
      lastname: leadData.lastname,
      email: leadData.email,
      phone: leadData.phone.number,
      course: leadData.course,
      city: leadData.city,
      response:
        response.data.leadType === "Fresh"
          ? "Fresh Lead added"
          : "Lead Repeated",
    };

    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(SheetData),
    };

    const SendDataToSheet = await fetch(
      "https://script.google.com/macros/s/AKfycbxRQAJU-4SH7y2uK37P29DoRP3wZPVV6rkMh7KuJzhWgLCW8zpZPoBD2LS7boURGQbCHg/exec",
      options
    );

    const sheetResponse = await SendDataToSheet.text();

    console.log(sheetResponse, "This is Sheet response");

    console.log("Response from upGrad:", response.status, response.data);

    // Return success response
    res.status(200).json({
      success: true,
      message: "Lead submitted successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error submitting lead:",
      error.response?.data || error.message
    );

    // Handle different error scenarios
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      res.status(error.response.status).json({
        success: false,
        message: "upGrad API Error",
        error: error.response.data,
        statusCode: error.response.status,
      });
    } else if (error.request) {
      // The request was made but no response was received
      res.status(503).json({
        success: false,
        message: "No response from upGrad API. Service might be unavailable.",
        error: error.message,
      });
    } else {
      // Something happened in setting up the request that triggered an Error
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error.message,
      });
    }
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

module.exports = app;
