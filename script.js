
// =====================================
// EXCHANGEX - CURRENCY CONVERTER
// API: Frankfurter API v2
// =====================================

const API_URL = "https://api.frankfurter.dev/v2/rate";

const CACHE_TIME = 10 * 60 * 1000;
const REQUEST_TIMEOUT = 12000;
const INPUT_DELAY = 350;

// HTML elements
const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");
const amountInput = document.getElementById("amount");

const resultElement = document.getElementById("result");
const rateElement = document.getElementById("rate");
const statusElement = document.getElementById("status");

const swapButton = document.getElementById("swapBtn");
const convertButton = document.getElementById("convertBtn");
const buttonText = document.getElementById("buttonText");

// State
const rateCache = new Map();

let currentController = null;
let requestId = 0;
let inputTimer = null;

// =====================================
// FORMAT NUMBERS
// =====================================

function formatNumber(value) {
    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2
    }).format(value);
}

function formatRate(value) {
    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6
    }).format(value);
}

// =====================================
// STATUS MESSAGE
// =====================================

function showStatus(message, type = "") {
    statusElement.textContent = message;
    statusElement.className = "status";

    if (type) {
        statusElement.classList.add(type);
    }
}

// =====================================
// GET EXCHANGE RATE
// =====================================

async function getExchangeRate(from, to) {

    if (from === to) {
        return {
            rate: 1,
            date: null
        };
    }

    const cacheKey = `${from}_${to}`;

    // Check cached rate
    const cached = rateCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TIME) {
        return cached.data;
    }

    const url = `${API_URL}/${encodeURIComponent(from)}/${encodeURIComponent(to)}`;

    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(
                `API request failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (
            typeof data.rate !== "number" ||
            !Number.isFinite(data.rate) ||
            data.rate <= 0 ||
            !data.date
        ) {
            throw new Error("Invalid API response.");
        }

        const rateData = {
            rate: data.rate,
            date: data.date
        };

        // Save rate in cache
        rateCache.set(cacheKey, {
            data: rateData,
            timestamp: Date.now()
        });

        return rateData;

    } finally {
        clearTimeout(timeoutId);
    }
}

// =====================================
// VALIDATE INPUT
// =====================================

function validateAmount() {

    const rawValue = amountInput.value.trim();

    if (rawValue === "") {
        return {
            valid: false,
            message: "Please enter an amount."
        };
    }

    const amount = Number(rawValue);

    if (!Number.isFinite(amount) || amount < 0) {
        return {
            valid: false,
            message: "Please enter a valid positive amount."
        };
    }

    if (amount > 1e15) {
        return {
            valid: false,
            message: "The amount is too large."
        };
    }

    return {
        valid: true,
        amount: amount
    };
}

// =====================================
// MAIN CONVERSION FUNCTION
// =====================================

async function convertCurrency() {

    // Cancel the previous request
    if (currentController) {
        currentController.abort();
    }

    const currentRequest = ++requestId;

    const validation = validateAmount();

    if (!validation.valid) {
        resultElement.textContent = "—";
        rateElement.textContent = "—";

        showStatus(validation.message, "error");

        convertButton.disabled = false;
        buttonText.textContent = "Convert Currency";

        return;
    }

    const from = fromCurrency.value;
    const to = toCurrency.value;
    const amount = validation.amount;

    convertButton.disabled = true;
    buttonText.textContent = "Converting...";

    resultElement.textContent = "Loading...";
    rateElement.textContent = "Loading...";

    showStatus("Getting the latest available exchange rate...");

    const controller = new AbortController();
    currentController = controller;

    const timeoutId = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    try {

        let rateData;

        if (from === to) {
            rateData = {
                rate: 1,
                date: null
            };
        } else {

            const cacheKey = `${from}_${to}`;
            const cached = rateCache.get(cacheKey);

            if (cached && Date.now() - cached.timestamp < CACHE_TIME) {
                rateData = cached.data;
            } else {

                const url = `${API_URL}/${encodeURIComponent(from)}/${encodeURIComponent(to)}`;

                const response = await fetch(url, {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    },
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error(
                        `Unable to get the exchange rate (${response.status}).`
                    );
                }

                const data = await response.json();

                if (
                    typeof data.rate !== "number" ||
                    !Number.isFinite(data.rate) ||
                    data.rate <= 0 ||
                    !data.date
                ) {
                    throw new Error("Invalid exchange rate received.");
                }

                rateData = {
                    rate: data.rate,
                    date: data.date
                };

                rateCache.set(cacheKey, {
                    data: rateData,
                    timestamp: Date.now()
                });
            }
        }

        // Ignore old responses
        if (currentRequest !== requestId) {
            return;
        }

        const convertedAmount = amount * rateData.rate;

        if (!Number.isFinite(convertedAmount)) {
            throw new Error("The converted amount is too large.");
        }

        // Display result
        resultElement.textContent = formatNumber(convertedAmount);

        // Display exchange rate
        rateElement.textContent =
            `1 ${from} = ${formatRate(rateData.rate)} ${to}`;

        if (rateData.date) {
            showStatus(
                `Reference rate date: ${rateData.date}`,
                "success"
            );
        } else {
            showStatus(
                "Both currencies are the same. Rate: 1:1.",
                "success"
            );
        }

    } catch (error) {

        if (currentRequest !== requestId) {
            return;
        }

        console.error("Currency conversion error:", error);

        resultElement.textContent = "Unavailable";
        rateElement.textContent = "Unavailable";

        if (error.name === "AbortError") {
            showStatus(
                "Request timed out. Please try again.",
                "error"
            );
        } else {
            showStatus(
                "Unable to connect to the exchange rate service. Check your internet connection and try again.",
                "error"
            );
        }

    } finally {

        clearTimeout(timeoutId);

        if (currentRequest === requestId) {
            convertButton.disabled = false;
            buttonText.textContent = "Convert Currency";

            if (currentController === controller) {
                currentController = null;
            }
        }
    }
}

// =====================================
// AUTOMATIC CONVERSION
// =====================================

function scheduleConversion() {

    clearTimeout(inputTimer);

    inputTimer = setTimeout(() => {
        convertCurrency();
    }, INPUT_DELAY);
}

// =====================================
// SWAP CURRENCIES
// =====================================

swapButton.addEventListener("click", () => {

    const previousFrom = fromCurrency.value;

    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousFrom;

    convertCurrency();
});

// =====================================
// EVENT LISTENERS
// =====================================

// Convert button
convertButton.addEventListener("click", () => {
    clearTimeout(inputTimer);
    convertCurrency();
});

// Amount input
amountInput.addEventListener("input", scheduleConversion);

// Currency selection
fromCurrency.addEventListener("change", () => {
    clearTimeout(inputTimer);
    convertCurrency();
});

toCurrency.addEventListener("change", () => {
    clearTimeout(inputTimer);
    convertCurrency();
});

// =====================================
// INITIALIZATION
// =====================================

convertCurrency();
