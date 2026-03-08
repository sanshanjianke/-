#!/bin/bash

echo "========================================"
echo " Comment Manager - Starting..."
echo "========================================"
echo

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed."
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing dependencies..."
    npm install
fi

if [ ! -d "server/node_modules" ]; then
    echo "[INFO] Installing server dependencies..."
    cd server && npm install && cd ..
fi

# Check if server is built
if [ ! -f "server/dist/index.js" ]; then
    echo "[INFO] Building server..."
    cd server && npm run build && cd ..
fi

echo
echo "[INFO] Starting server..."
echo "[INFO] Open http://localhost:3000 in your browser"
echo
node server/dist/index.js