#!/bin/bash
npx serve dist -s -l tcp://0.0.0.0:${PORT:-3000}

