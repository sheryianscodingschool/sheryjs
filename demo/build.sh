#!/bin/sh
# Copy the latest IIFE build into the demo and stamp it.
cd "$(dirname "$0")/.."
cp dist/Shery.js demo/Shery.js
printf '{"commit":"%s","time":"%s"}\n' "$(git rev-parse --short HEAD)" "$(date -u +%Y-%m-%dT%H:%MZ)" > demo/build.json
