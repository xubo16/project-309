#!/bin/bash
PORT=${PORT:-8080}
npx serve dist -s -l tcp://0.0.0.0:$PORT

