# ExchangeX — Currency Converter

## About the Project

**ExchangeX** is a simple and responsive currency converter web application. It allows users to convert amounts between different currencies using exchange rate data from an external API.

The project is built with HTML, CSS, and JavaScript. It has a clean interface and works on desktop and mobile devices.

## Features

- **Currency Conversion** — convert amounts between different currencies.
- **Multiple Currencies** — supports USD, EUR, KGS, GBP, RUB, CNY, KZT, JPY, and more.
- **Quick Currency Selection** — quickly select popular currencies.
- **Swap Currencies** — switch the source and target currencies.
- **Conversion History** — view the last five conversions.
- **Dark Mode** — switch between light and dark themes.
- **Copy Result** — copy the converted amount.
- **Exchange Rate Information** — view the exchange rate and its publication date.
- **Responsive Design** — works on desktop, tablet, and mobile devices.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Frankfurter API
- Local Storage

## API Integration

This project uses the **Frankfurter API** to retrieve exchange rate data.

API website: https://www.frankfurter.dev/

Example API endpoint:

`https://api.frankfurter.dev/v2/rate/USD/KGS`

The API provides reference exchange rates without requiring an API key.

**Note:** Exchange rates are reference rates and may not match real-time bank or exchange-office rates.

## Project Structure

```text
ExchangeX/
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## How to Run the Project

1. Download or clone the repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` using the Live Server extension.
4. The application will open in your browser.

You can also open `index.html` directly in a web browser.

## How to Use

1. Enter the amount you want to convert.
2. Select the source currency.
3. Select the target currency.
4. Click the **Convert** button.
5. View the converted amount and exchange rate.
6. Use the swap button to reverse the currencies.
7. Copy the result or check your conversion history.

## Additional Information

- The application retrieves exchange rates through an external API.
- Recent conversion history and theme preferences are saved in the browser using Local Storage.
- An internet connection is required to retrieve exchange rates.

## Author

Student Project — Currency Converter with API Integration

## License

This project was created for educational purposes.
