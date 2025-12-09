#!/bin/bash
set -e
PORT=${PORT:-3000}
echo "Starting server on port $PORT"
exec serve dist -s -l tcp://0.0.0.0:$PORT

