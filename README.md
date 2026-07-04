# Northstar Planner

Northstar Planner is a lightweight browser-based to-do and goal tracking app. It includes:

- preset and custom task categories
- estimated duration for each task
- recurring weekly tasks
- due dates, planned start times, and reminders
- a calendar that shows completed goals and due tasks
- a weekly review section for completed work
- local storage so your data stays in the browser

## Run

Open [index.html](/Users/gabri/Documents/New project/index.html) in a browser.

## Install On iPhone

This app is currently a web app, not yet a native iOS App Store app.

To install it on your iPhone:

1. Put the project on a normal `https://` website.
2. Open the site in Safari on your iPhone.
3. Tap `Share`.
4. Tap `Add to Home Screen`.
5. Save it and it will appear like an app icon.

For the full beginner walkthrough, open [BEGINNER_IPHONE_SETUP.md](/Users/gabri/Documents/New project/BEGINNER_IPHONE_SETUP.md).

For local editing and testing in Visual Studio Code, open [VSCODE_TESTING_GUIDE.md](/Users/gabri/Documents/New project/VSCODE_TESTING_GUIDE.md).

## Code Structure

- [index.html](/Users/gabri/Documents/New project/index.html): app structure and install setup
- [styles.css](/Users/gabri/Documents/New project/styles.css): layout and visual design
- [app.js](/Users/gabri/Documents/New project/app.js): tasks, calendar, weekly review, recurring logic, reminders
- [manifest.webmanifest](/Users/gabri/Documents/New project/manifest.webmanifest): install metadata
- [service-worker.js](/Users/gabri/Documents/New project/service-worker.js): offline caching
- [icon.svg](/Users/gabri/Documents/New project/icon.svg): app icon

## Notes

- The app now shows reminders inside the app itself using in-app notification toasts.
- System notifications can appear on supported devices after permission is allowed.
- Data is stored locally in your browser using `localStorage`.
- For true background phone notifications on iPhone, the app must be hosted on `https://`, opened from Safari, added to the Home Screen, and connected to a push backend.
