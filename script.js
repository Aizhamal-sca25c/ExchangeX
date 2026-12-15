// =====================================
// EXCHANGEX - CURRENCY CONVERTER
// API: ExchangeRate-API (Supports KGS & 160+ currencies)
// =====================================

const API_URL = "https://er-api.com";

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
// HELPER FOR BUTTON TEXT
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
// STATUS MESSAGE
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
// VALIDATE INPUT
// =====================================

function validateAmount() {
    if (!amountInput) {
        return { valid: false, message: "Amount input not found." };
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
    if (currentController) {
        currentController.abort();
    }

    const currentRequest = ++requestId;
    const validation = validateAmount();

    if (!validation.valid) {
        if (resultElement) resultElement.textContent = "—";
        if (rateElement) rateElement.textContent = "—";

        showStatus(validation.message, "error");

        if (convertButton) convertButton.disabled = false;
        setButtonLabel("Convert Currency →");

        return;
    }

    const from = fromCurrency.value;
    const to = toCurrency.value;
    const amount = validation.amount;

    if (convertButton) convertButton.disabled = true;
    setButtonLabel("Converting...");

    if (resultElement) resultElement.textContent = "Loading...";
    if (rateElement) rateElement.textContent = "Loading...";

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
                const url = `${API_URL}/${encodeURIComponent(from)}`;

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
                const targetRate = data?.rates?.[to];

                if (
                    data.result !== "success" ||
                    typeof targetRate !== "number" ||
                    !Number.isFinite(targetRate) ||
                    targetRate <= 0
                ) {
                    throw new Error("Invalid exchange rate received.");
                }

                const cleanDate = data.time_last_update_utc
                    ? new Date(data.time_last_update_utc).toISOString().split("T")[0]
                    : null;

                rateData = {
                    rate: targetRate,
                    date: cleanDate
                };

                rateCache.set(cacheKey, {
                    data: rateData,
                    timestamp: Date.now()
                });
            }
        }

        if (currentRequest !== requestId) {
            return;
        }

        const convertedAmount = amount * rateData.rate;

        if (!Number.isFinite(convertedAmount)) {
            throw new Error("The converted amount is too large.");
        }

        if (resultElement) {
            resultElement.textContent = formatNumber(convertedAmount);
        }

        if (rateElement) {
            rateElement.textContent = `1 ${from} = ${formatRate(rateData.rate)} ${to}`;
        }

        if (rateData.date) {
            showStatus(`Reference rate date: ${rateData.date}`, "success");
        } else {
            showStatus("Both currencies are the same. Rate: 1:1.", "success");
        }

    } catch (error) {
        if (currentRequest !== requestId) {
            return;
        }

        console.error("Currency conversion error:", error);

        if (resultElement) resultElement.textContent = "Unavailable";
        if (rateElement) rateElement.textContent = "Unavailable";

        if (error.name === "AbortError") {
            showStatus("Request timed out. Please try again.", "error");
        } else {
            showStatus(
                "Unable to connect to the exchange rate service. Check your internet connection and try again.",
                "error"
            );
        }

    } finally {
        clearTimeout(timeoutId);

        if (currentRequest === requestId) {
            if (convertButton) convertButton.disabled = false;
            setButtonLabel("Convert Currency →");
        }
    }
}

// =====================================
// EVENT LISTENERS
// =====================================

if (swapButton) {
    swapButton.addEventListener("click", () => {
        const temp = fromCurrency.value;
        fromCurrency.value = toCurrency.value;
        toCurrency.value = temp;
        convertCurrency();
    });
}

if (convertButton) {
    convertButton.addEventListener("click", (e) => {
        e.preventDefault();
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

// Run on page load
convertCurrency();
