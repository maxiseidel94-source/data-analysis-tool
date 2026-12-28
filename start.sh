#!/bin/sh
# Starts the Data Analysis Tool on this computer only (127.0.0.1) and opens it in the browser.
# Your data never leaves this computer. Close this window (or press Ctrl+C) to stop the tool.
cd "$(dirname "$0")" || exit 1
PORT=8765
URL="http://127.0.0.1:$PORT/"

if command -v python3 >/dev/null 2>&1; then PY=python3
elif command -v python >/dev/null 2>&1; then PY=python
else
  echo "Python 3 is needed to start the tool. Please install it from https://www.python.org/ and try again."
  exit 1
fi

echo "Starting the Data Analysis Tool at $URL"
echo "Keep this window open while you use the tool. Press Ctrl+C to stop."
"$PY" -m http.server "$PORT" --bind 127.0.0.1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' INT TERM EXIT
sleep 1
if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1
elif command -v open >/dev/null 2>&1; then open "$URL"
else echo "Open $URL in your browser."
fi
wait $SERVER
