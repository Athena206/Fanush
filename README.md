# Winter Sky 2027

An interactive, browser-based wish lantern experience built with HTML, CSS, and JavaScript.

Visitors can write a short wish, optionally add a name, and release it into an animated night sky. Wishes are shared through Firebase Realtime Database when available, with local storage as an offline fallback.

## Features

- Animated night sky with twinkling stars
- Floating lanterns with responsive movement and sway effects
- Wish submission with 80-character and 20-character limits
- Optional sender names
- Lantern detail modal with timestamp
- Live Firebase Realtime Database updates
- Automatic `localStorage` fallback
- Keyboard and accessible modal controls
- Mobile and reduced-motion support

## Project Structure

```text
.
├── index.html  # Page structure and Firebase SDK imports
├── style.css   # Theme, animations, layout, and responsive styles
├── script.js   # Wish creation, data storage, and lantern rendering
└── README.md
```

## Run Locally

No build step or package installation is required.

1. Start a local web server in the project directory.
2. Open `http://localhost:8000` in a browser.

For example, with Python:

```powershell
python -m http.server 8000
```

You can also open `index.html` directly, although a local server is recommended for consistent browser behavior.

## Firebase Setup

The project uses the Firebase compat SDK loaded from Google's CDN. Firebase configuration is located near the top of `script.js`.

To connect the project to another Firebase project:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Add a Web app to the project.
3. Enable **Realtime Database**.
4. Copy the Web app configuration and replace the `firebaseConfig` values in `script.js`.
5. Add an appropriate database security rule for the `/lanterns` path.

Wishes are stored under the `lanterns` database node with this shape:

```json
{
  "text": "My wish",
  "author": "Optional name",
  "timestamp": 1780000000000,
  "xPos": 45.5
}
```

If Firebase cannot initialize or the CDN is unavailable, the application displays starter wishes and saves newly submitted wishes in the browser's `localStorage`.

## Browser Support

The site uses modern JavaScript and CSS features. It is intended for current versions of Chrome, Edge, Firefox, and Safari.
