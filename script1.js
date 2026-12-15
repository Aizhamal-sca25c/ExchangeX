
// =====================================
// EXCHANGEX - CURRENCY CONVERTER
// API: ExchangeRate-API
// =====================================

const API_URL = "https://open.er-api.com/v6/latest";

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
// BUTTON LABEL
// =====================================

function setButtonLabel(text) {
    if (buttonText) {
        buttonText.textContent = text;
    } else if (convertButton) {
        convertButton.textContent = text;
    }
}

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
// STATUS
// =====================================

function showStatus(message, type = "") {
    if (!statusElement) return;

    statusElement.textContent = message;
    statusElement.className = "status";

    if (type) {
        statusElement.classList.add(type);
    }
}

// =====================================
// VALIDATE AMOUNT
// =====================================

function validateAmount() {
    if (!amountInput) {
        return {
            valid: false,
            message: "Amount input not found."
        };
    }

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
            message: "Please enter a valid amount."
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
        amount
    };
}

// =====================================
// GET EXCHANGE RATE
// =====================================

async function getExchangeRate(from, to, signal) {

    const cacheKey = `${from}_${to}`;

    const cached = rateCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TIME) {
        return cached.data;
    }

    const url = `${API_URL}/${encodeURIComponent(from)}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json"
        },
        signal
    });

    if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    if (
        data.result !== "success" ||
        !data.rates ||
        typeof data.rates[to] !== "number" ||
        !Number.isFinite(data.rates[to]) ||
        data.rates[to] <= 0
    ) {
        throw new Error("Invalid exchange rate.");
    }

    const rateData = {
        rate: data.rates[to],
        date: data.time_last_update_utc
            ? new Date(data.time_last_update_utc)
                .toISOString()
                .split("T")[0]
            : null
    };

    rateCache.set(cacheKey, {
        data: rateData,
        timestamp: Date.now()
    });

    return rateData;
}

// =====================================
// MAIN CONVERSION
// =====================================

async function convertCurrency() {

    if (currentController) {
        currentController.abort();
    }

    const currentRequest = ++requestId;

    const validation = validateAmount();

    if (!validation.valid) {
        if (resultElement) resultElement.textContent = "—";
        if (rateElement) rateElement.textContent = "—";

        showStatus(validation.message, "error");

        if (convertButton) {
            convertButton.disabled = false;
        }

        setButtonLabel("Convert Currency →");
        return;
    }

    if (!fromCurrency || !toCurrency) {
        showStatus("Currency selectors not found.", "error");
        return;
    }

    const from = fromCurrency.value;
    const to = toCurrency.value;
    const amount = validation.amount;

    if (!from || !to) {
        showStatus("Please select both currencies.", "error");
        return;
    }

    if (convertButton) {
        convertButton.disabled = true;
    }

    setButtonLabel("Converting...");

    if (resultElement) resultElement.textContent = "Loading...";
    if (rateElement) rateElement.textContent = "Loading...";

    showStatus("Getting the latest exchange rate...");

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
            rateData = await getExchangeRate(
                from,
                to,
                controller.signal
            );
        }

        if (currentRequest !== requestId) return;

        const convertedAmount = amount * rateData.rate;

        if (!Number.isFinite(convertedAmount)) {
            throw new Error("Converted amount is too large.");
        }

        if (resultElement) {
            resultElement.textContent = formatNumber(convertedAmount);
        }

        if (rateElement) {
            rateElement.textContent =
                `1 ${from} = ${formatRate(rateData.rate)} ${to}`;
        }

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

        if (currentRequest !== requestId) return;

        if (error.name === "AbortError") {
            showStatus(
                "Request timed out. Please try again.",
                "error"
            );
        } else {
            console.error("Currency conversion error:", error);

            showStatus(
                "Unable to connect. Please check your internet connection.",
                "error"
            );
        }

        if (resultElement) resultElement.textContent = "Unavailable";
        if (rateElement) rateElement.textContent = "Unavailable";

    } finally {

        clearTimeout(timeoutId);

        if (currentRequest === requestId) {

            currentController = null;

            if (convertButton) {
                convertButton.disabled = false;
            }

            setButtonLabel("Convert Currency →");
        }
    }
}

// =====================================
// EVENT LISTENERS
// =====================================

if (swapButton && fromCurrency && toCurrency) {

    swapButton.addEventListener("click", () => {

        const temp = fromCurrency.value;

        fromCurrency.value = toCurrency.value;
        toCurrency.value = temp;

        convertCurrency();
    });
}

if (convertButton) {

    convertButton.addEventListener("click", (event) => {

        event.preventDefault();

        convertCurrency();
    });
}

if (amountInput) {

    amountInput.addEventListener("input", () => {

        clearTimeout(inputTimer);

        inputTimer = setTimeout(() => {
            convertCurrency();
        }, INPUT_DELAY);
    });
}

if (fromCurrency) {
    fromCurrency.addEventListener("change", convertCurrency);
}

if (toCurrency) {
    toCurrency.addEventListener("change", convertCurrency);
}

// =====================================
// INITIALIZE
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    convertCurrency();
});

